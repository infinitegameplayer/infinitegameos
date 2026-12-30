// Every write to a list's segment in Resend goes through this file.
// Byte-identical on lanebelone, sidequesthq and infinitegameos.
//
// Resend keeps two separate things about a person:
//   - which segments they are in. One segment is one list.
//   - one `unsubscribed` flag, which stops every list at once.
//
// So leaving one list takes the person out of that segment and leaves the flag
// alone. The flag goes up only when they leave everything: on our pages
// (leaveEverything), through their mail app's button or on Resend's own page.
//
// Only a person's own proven press takes the flag down (joinSegment). Whatever
// we do by ourselves, such as a purchase, a resume or a form anyone could have
// typed the address into, uses addToSegment, which never touches the flag of
// someone Resend already knows. Before 2026-12-29 all of it went through the
// Audiences calls, where leaving one list raised the flag and silenced the rest.
//
// Nothing here throws. Supabase is the truth, and the sweep before each letter
// (reconcile-resend-audiences.mjs) corrects a segment a failed call left behind.
//
// The key that sends mail can't read or write a contact: Resend answers "This API
// key is restricted to only send emails" (seen live 2026-12-29). So this file has
// its own, RESEND_LISTS_KEY, set in production only. Resend's one wider key type is
// full access, so nothing else on the site uses it.

import { Resend } from 'resend'

// The names and env vars still say "audience": the ids are the same objects.
export type SegmentRef = { audienceName: string; audienceEnv: string }
type Person = { email: string; firstName?: string; lastName?: string }
type ApiResult = { error?: { name?: string; message?: string } | null } | null | undefined

const idCache = new Map<string, string>()

async function segmentId(resend: Resend, ref: SegmentRef): Promise<string | null> {
  const fromEnv = process.env[ref.audienceEnv]
  if (fromEnv) return fromEnv
  const cached = idCache.get(ref.audienceName)
  if (cached) return cached
  const res = await resend.segments.list({ limit: 100 })
  const found = res.data?.data?.find((s) => s.name === ref.audienceName)
  if (!found?.id) {
    console.error(`resend-segments: no segment named "${ref.audienceName}"`, res.error?.message ?? '')
    return null
  }
  idCache.set(ref.audienceName, found.id)
  return found.id
}

const isMissing = (r: ApiResult) => r?.error?.name === 'not_found'

// The SDK returns an API error rather than throwing it, so each result is read.
function report(what: string, r: ApiResult): void {
  if (r?.error) console.error(`resend-segments ${what}:`, r.error.message)
}

async function guarded<T>(what: string, fallback: T, run: (resend: Resend) => Promise<T>): Promise<T> {
  try {
    return await run(new Resend(process.env.RESEND_LISTS_KEY || process.env.RESEND_API_KEY))
  } catch (err) {
    console.error(`resend-segments ${what}:`, err instanceof Error ? err.message : err)
    return fallback
  }
}

// The person asked to be on this list and proved it is them. Adds them to the
// segment and takes the flag down. Someone coming back after leaving everything
// asked for this one list, so the segments they were still in are passed as
// `leave` and go first: taking the flag down would switch those back on.
export async function joinSegment(ref: SegmentRef, person: Person, leave: SegmentRef[] = []): Promise<void> {
  await guarded('join', undefined, async (resend) => {
    const id = await segmentId(resend, ref)
    if (!id) return
    for (const other of leave) await leaveSegment(other, person.email)
    report('join create', await resend.contacts.create({ ...person, unsubscribed: false, segments: [{ id }] }))
    // create also updates a person Resend already knows (observed 2026-12-29),
    // but its docs don't say so. This line holds if that ever changes.
    report('join flag', await resend.contacts.update({ email: person.email, unsubscribed: false }))
  })
}

// Puts someone in a segment without deciding anything about the flag.
export async function addToSegment(ref: SegmentRef, person: Person): Promise<void> {
  await guarded('add', undefined, async (resend) => {
    const id = await segmentId(resend, ref)
    if (!id) return
    const added = await resend.contacts.segments.add({ email: person.email, segmentId: id })
    if (!isMissing(added)) return report('add', added)
    // "Missing" can mean the segment. Only a person Resend truly does not hold is
    // created, since creating one it does hold would take their flag down.
    if (!isMissing(await resend.contacts.get({ email: person.email }))) return report('add', added)
    report('add create', await resend.contacts.create({ ...person, unsubscribed: false, segments: [{ id }] }))
  })
}

// Leave one list. Every other list stays on.
export async function leaveSegment(ref: SegmentRef, email: string): Promise<void> {
  await guarded('leave', undefined, async (resend) => {
    const id = await segmentId(resend, ref)
    if (!id) return
    const left = await resend.contacts.segments.remove({ email, segmentId: id })
    if (!isMissing(left)) report('leave', left)
  })
}

// Leave everything. The flag stops every list, whatever segments remain.
export async function leaveEverything(email: string): Promise<void> {
  await guarded('leave everything', undefined, async (resend) => {
    const off = await resend.contacts.update({ email, unsubscribed: true })
    if (!isMissing(off)) report('leave everything', off)
  })
}

// Is the flag up? null means Resend could not be read.
export async function hasLeftEverything(email: string): Promise<boolean | null> {
  return guarded<boolean | null>('read', null, async (resend) => {
    const res = await resend.contacts.get({ email })
    if (isMissing(res)) return false
    if (res?.error || !res?.data) {
      report('read', res)
      return null
    }
    return res.data.unsubscribed === true
  })
}

// An address change. A leave travels with the person, and one the new address
// already made stands. When either cannot be read the flag goes up: the sweep
// names that person, where mail to someone who left would go unnoticed.
export async function moveAddress(refs: SegmentRef[], oldEmail: string, newEmail: string): Promise<void> {
  await guarded('move', undefined, async (resend) => {
    const staysOff = (await hasLeftEverything(oldEmail)) !== false || (await hasLeftEverything(newEmail)) !== false
    if (refs.length || staysOff) {
      const segments: { id: string }[] = []
      for (const ref of refs) {
        const id = await segmentId(resend, ref)
        if (id) segments.push({ id })
      }
      const moved = await resend.contacts.create({ email: newEmail, unsubscribed: staysOff, segments })
      // The old address may hold the only record of a leave, so it stays.
      if (moved.error) return report('move create', moved)
    }
    // Flag first, so a failed delete still stops mail to the old address.
    const off = await resend.contacts.update({ email: oldEmail, unsubscribed: true })
    if (isMissing(off)) return
    report('move flag', off)
    report('move remove', await resend.contacts.remove({ email: oldEmail }))
  })
}
