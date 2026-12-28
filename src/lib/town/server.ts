import 'server-only'
// Wires the parts together for the deployed site. Where storage is missing or
// down, no place opens and the form asks the visitor to try again in a moment.

import { createHash, randomBytes } from 'node:crypto'
import { after } from 'next/server'
import { Resend } from 'resend'
import { getSupabaseAdmin } from '@/lib/supabase'
import { visitorDay } from '@/lib/agent-log/salt'
import { PLACE_ID, type AnswerResponse, type PublicPlace, type TownView } from './contract'
import { connectionOf } from './door'
import { createReader } from './reader'
import { openPlace, SECRET, type Notice } from './service'
import { supabaseStore, type TownStore } from './store'

const SHOWN = 40
const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789' // 32, so a byte maps evenly
const NOTIFY_TO = process.env.TOWN_NOTIFY_TO || 'support@sidequesthq.co'

const hash = async (secret: string) => createHash('sha256').update(secret).digest('hex')
const newId = () => Array.from(randomBytes(10), (b) => ALPHABET[b % 32]).join('')
const newSecret = () => randomBytes(32).toString('base64url')
const env = () => (process.env.VERCEL_ENV === 'production' ? 'production' : 'preview')

const store = (): TownStore => supabaseStore(getSupabaseAdmin(), env())

// Today's marker for one visitor: the site's daily salt over their connection,
// which nobody can work back once the day's salt is deleted. The browser name is
// left out, so changing it buys no extra answers.
async function visitorMarker(ip: string): Promise<string> {
  const { data, error } = await getSupabaseAdmin().rpc('page_request_salt')
  const row = (Array.isArray(data) ? data[0] : data) as { salt?: string } | undefined
  if (error || !row?.salt) throw new Error('town: no salt')
  return visitorDay(row.salt, connectionOf(ip), 'town')
}

function notify(what: Notice): void {
  const key = process.env.RESEND_API_KEY
  if (!key) return
  const next =
    what === 'closed by a flood'
      ? 'Answers arrived far faster than people write them, so the town closed itself. Every place still stands. It stays closed until a person turns it back on.'
      : 'The town reached its daily limit for AI reading. New places open as plain cottages until midnight UTC. Nothing is needed unless this looks wrong.'
  after(async () => {
    try {
      const { error } = await new Resend(key).emails.send({
        from: 'Infinite Game OS <play@infinitegameos.io>',
        to: NOTIFY_TO,
        subject: `The 15-Hour Week (${env()}): ${what}`,
        text: next,
      })
      if (error) console.error('town: notice not sent')
    } catch {
      console.error('town: notice not sent')
    }
  })
}

export async function answer(body: unknown, ip: string | null): Promise<AnswerResponse> {
  if (!ip) return { ok: false, why: 'unavailable' }
  let visitor: string
  try {
    visitor = await visitorMarker(ip)
  } catch (err) {
    console.error(err instanceof Error ? err.message : 'town: no marker')
    return { ok: false, why: 'unavailable' }
  }
  const key = process.env.TOWN_ANTHROPIC_API_KEY
  if (!key) console.error('town: no reader key, so every place opens as a cottage')
  return openPlace(body, visitor, {
    store: store(),
    read: key ? createReader(key) : async () => null,
    hash,
    newId,
    newSecret,
    log: (line) => console.error(line),
    notify,
  })
}

export async function placeById(id: string): Promise<PublicPlace | null> {
  try {
    return await store().byId(id)
  } catch (err) {
    console.error(err instanceof Error ? err.message : 'town: placeById failed')
    return null
  }
}

export async function removeBySecret(secret: unknown): Promise<boolean> {
  return typeof secret === 'string' && SECRET.test(secret) ? store().remove(await hash(secret)) : false
}

export async function townView(beside: string | null): Promise<TownView> {
  const s = store()
  if (!beside || !PLACE_ID.test(beside)) return s.view(SHOWN)
  const [view, mine, nextDoor] = await Promise.all([s.view(SHOWN), s.byId(beside), s.nextDoorTo(beside)])
  return { ...view, beside: { live: mine !== null, nextDoor } }
}
