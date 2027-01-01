import { NextRequest, NextResponse } from 'next/server'
import { refuseBots } from '@/lib/bot-guard'
import { refuseAutomatic } from '@/lib/press-only'
import { Resend } from 'resend'
import { addToSegment, hasLeftEverything } from '@/lib/resend-segments'
import { getSupabaseAdmin } from '@/lib/supabase'
import { signEmailToken, signExpiringToken } from '@/lib/unsubscribe-token'
import { renderEmailShell } from '@/lib/email-shell'
import { leftThisListBefore } from '@/lib/list-return'
import { leaveHeaders } from '@/lib/one-click'
import { cleanSource } from '@/lib/signup-source'
import { screenPost, TOO_QUICK_MESSAGE, TOO_QUICK_STATUS } from '@/lib/form-screen'
import {
  LIST_WELCOME_BACK_SUBJECT,
  WELCOME_SUBJECT,
  buildListWelcomeBackHtml,
  buildWelcomeHtml,
  cleanName,
} from '@/lib/igos-welcome'

const RESEND_API_KEY = process.env.RESEND_API_KEY
const SEGMENT_ID = process.env.RESEND_AUDIENCE_INFINITE_GAME_ID
const SEGMENT = { audienceName: 'Infinite Game', audienceEnv: 'RESEND_AUDIENCE_INFINITE_GAME_ID' }
const FROM = 'Lane Belone <play@infinitegameos.io>'
const REPLY_TO = 'play@infinitegameos.io'
const TAG = 'infinite_game_subscriber'
// The contacts.source_site check constraint allows 'igos', not 'infinitegameos'.
// Inserting the long form failed the constraint and silently dropped new
// IGOS-only contacts at the mirror step. Phase 6 fold-in, fixed 2026-06-02.
const SOURCE_SITE = 'igos'
const SITE_URL = 'https://www.infinitegameos.io'
// Where a held sign-up is shown to Lane. An ordinary one stays silent: the
// welcome email is its confirmation.
const OWNER_NOTIFY_TO = process.env.IGOS_FORM_NOTIFY_TO || REPLY_TO

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const WELCOME_BACK_SUBJECT = 'Want back in?'
const WELCOME_BACK_PREVIEW = 'Pick what you want to receive.'

// Sent instead of a silent re-add when an address that unsubscribed signs up
// again through this public form, which cannot prove the person asked. The
// link opens their own preferences, where one click restores any list
// (Site Defensibility Read 2026-10-25).
function buildWelcomeBackHtml(opts: { unsubscribeUrl: string; preferencesUrl: string; firstName?: string }) {
  const name = cleanName(opts.firstName)
  const greeting = name ? `Hey ${name},` : 'Hey there,'
  const body = `
    <p>${greeting}</p>
    <p>This address just asked to join the list again. You unsubscribed a while back, so I wanted to hear it from you before adding you back.</p>
    <p>If that was you, <a href="${opts.preferencesUrl}" style="color:#22d3ee;text-decoration:none">pick what you want to receive</a>.</p>
    <p>If it wasn't you, ignore this and nothing changes.</p>
    <p style="margin-top:2rem">With Joyful Sovereignty,</p>
    <p style="margin-top:0">Lane</p>
  `
  return renderEmailShell({
    body,
    unsubscribeUrl: opts.unsubscribeUrl,
    preferencesUrl: opts.preferencesUrl,
    preview: WELCOME_BACK_PREVIEW,
  })
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// A sign-up that looks automated (form-screen.ts): saved, shown to Lane, and
// nothing sent to the address or added to a list. True when either landed.
async function holdForLane(opts: { email: string; firstName?: string; source: string; why: string; attribution?: Record<string, string> }): Promise<boolean> {
  const askedFor = 'to join Infinite Game OS updates'
  let landed = false
  try {
    const { error } = await getSupabaseAdmin().from('form_submissions').insert({
      contact_email: opts.email,
      form_id: 'igos-subscribe',
      form_name: 'igos-subscribe',
      fields: { email: opts.email, ...(opts.firstName ? { firstName: opts.firstName } : {}), source: opts.source, possibleSpam: opts.why, askedFor, ...(opts.attribution ? { attribution: opts.attribution } : {}) },
      processed: false,
    })
    if (error) throw new Error(error.message)
    landed = true
  } catch (err) {
    console.error('igos-subscribe held save error:', err instanceof Error ? err.message : err)
  }
  try {
    const { error } = await new Resend(RESEND_API_KEY).emails.send({
      from: FROM,
      replyTo: opts.email,
      to: OWNER_NOTIFY_TO,
      subject: '[Possible spam] New infinitegameos.io signup',
      html: `<p>This one may be spam: ${opts.why}. It is saved. Nothing was sent to the address and no list was joined, so anything it asked for is yours to do by hand.</p><p><strong>Name:</strong> ${escapeHtml(opts.firstName || 'Not provided')}<br><strong>Email:</strong> ${escapeHtml(opts.email)}<br><strong>From:</strong> ${escapeHtml(opts.source)}<br><strong>Asked for:</strong> ${askedFor}</p>`,
    })
    if (error) throw new Error(error.message)
    landed = true
  } catch (err) {
    console.error('igos-subscribe held notice error:', err instanceof Error ? err.message : err)
  }
  return landed
}

// A sign-up that landed, kept as a row like the sibling sites' forms, so where
// people came from can be read. Marked processed: nobody has to answer it. A
// failure is logged and never costs the reader the sign-up.
async function recordSignup(opts: { email: string; firstName?: string; source: string; attribution?: Record<string, string> }): Promise<void> {
  try {
    const { error } = await getSupabaseAdmin().from('form_submissions').insert({
      contact_email: opts.email,
      form_id: 'igos-subscribe',
      form_name: 'igos-subscribe',
      fields: { email: opts.email, ...(opts.firstName ? { firstName: opts.firstName } : {}), source: opts.source, ...(opts.attribution ? { attribution: opts.attribution } : {}) },
      processed: true,
    })
    if (error) throw new Error(error.message)
  } catch (err) {
    console.error('igos-subscribe record error:', err instanceof Error ? err.message : err)
  }
}

function pathToSource(source: unknown): string {
  if (typeof source !== 'string' || !source) return 'form:updates'
  if (source === '/updates') return 'form:updates-index'
  if (source.startsWith('/updates/')) return `form:updates-post:${source.slice('/updates/'.length)}`
  return `form:${source}`
}

async function applySupabaseMirror(opts: {
  email: string
  firstName?: string
  source: string
}): Promise<void> {
  const supabase = getSupabaseAdmin()
  const { data: existing, error: selectErr } = await supabase
    .from('contacts')
    .select('id, tags, first_name, unsubscribed')
    .eq('email', opts.email)
    .maybeSingle()
  if (selectErr) throw selectErr

  if (existing) {
    const currentTags: string[] = Array.isArray(existing.tags) ? existing.tags : []
    const mergedTags = currentTags.includes(TAG) ? currentTags : [...currentTags, TAG]
    const updates: Record<string, unknown> = {
      tags: mergedTags,
      unsubscribed: false,
      unsubscribed_at: null,
    }
    // Only fill first_name when the row lacks one, matching the lanebelone
    // opt-in guard so a later capture never overwrites an earlier name.
    if (opts.firstName && !existing.first_name) updates.first_name = opts.firstName
    const { error: updateErr } = await supabase
      .from('contacts')
      .update(updates)
      .eq('id', existing.id)
    if (updateErr) throw updateErr
    return
  }

  const { error: insertErr } = await supabase.from('contacts').insert({
    email: opts.email,
    first_name: opts.firstName ?? null,
    source_site: SOURCE_SITE,
    source_form: opts.source,
    tags: [TAG],
  })
  if (insertErr) throw insertErr
}

export async function POST(req: NextRequest) {
  let payload: Record<string, unknown>
  try {
    payload = (await req.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }
  // The join from an email link (/updates/join) acts only on a person's press
  // (press-only.ts): an automatic request changes nothing. A typed form or a
  // press passes the ordinary BotID check.
  const refused = refuseAutomatic('/api/igos-subscribe', payload?.mode)
  if (refused) return refused
  const blocked = await refuseBots({ route: '/api/igos-subscribe' })
  if (blocked) return blocked

  try {
    const { email, firstName, honeypot, openedAt, sentAt, source } = payload
    // The one-tap join page (/updates/join) arrives prefilled, so there is no
    // typing to time: its client sends no times and a quick tap is welcome. A
    // filled trap there is still held, never dropped for the missing times.
    const oneTap = source === '/updates/join' && openedAt === undefined && sentAt === undefined
    const screening = oneTap ? screenPost({ honeypot, openedAt: 0, sentAt: 60_000 }) : screenPost({ honeypot, openedAt, sentAt })
    if (screening.verdict === 'drop') return NextResponse.json({ ok: true }, { status: 200 })
    if (screening.verdict === 'too-quick') {
      return NextResponse.json({ error: TOO_QUICK_MESSAGE }, { status: TOO_QUICK_STATUS })
    }

    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return NextResponse.json(
        { error: 'Please enter a valid email.' },
        { status: 400 }
      )
    }

    if (!RESEND_API_KEY || !SEGMENT_ID) {
      console.error(
        'igos-subscribe: missing RESEND_API_KEY or RESEND_AUDIENCE_INFINITE_GAME_ID'
      )
      return NextResponse.json(
        { error: 'Subscribe is offline. Try again later.' },
        { status: 500 }
      )
    }

    const normalizedEmail = email.trim().toLowerCase()
    const normalizedFirstName = cleanName(firstName)
    const sourceForm = pathToSource(source)
    const attribution = cleanSource(payload.attribution)

    if (screening.verdict === 'held') {
      const landed = await holdForLane({ email: normalizedEmail, firstName: normalizedFirstName, source: sourceForm, why: screening.why, attribution })
      return landed
        ? NextResponse.json({ ok: true, status: 'held' }, { status: 200 })
        : NextResponse.json({ error: 'Subscribe is offline. Try again later.' }, { status: 500 })
    }

    // An address that unsubscribed is not re-added from this form. It gets one
    // welcome-back email and the response stays the same, so the form never
    // reveals who opted out. A lookup failure falls through to the ordinary
    // path, as the mirror below already tolerates its own failure.
    let returning = false
    try {
      const { data: prior } = await getSupabaseAdmin()
        .from('contacts')
        .select('unsubscribed, first_name, tags')
        .eq('email', normalizedEmail)
        .maybeSingle()
      // A leave made through a mail app or Resend's page is known only to Resend.
      if (prior && (prior.unsubscribed === true || (await hasLeftEverything(normalizedEmail)) === true)) {
        const unsubscribeUrl = `${SITE_URL}/unsubscribe?email=${encodeURIComponent(normalizedEmail)}&token=${signEmailToken(normalizedEmail)}`
        const preferencesUrl = `${SITE_URL}/preferences?email=${encodeURIComponent(normalizedEmail)}&token=${signExpiringToken(normalizedEmail)}`
        await new Resend(RESEND_API_KEY).emails.send({
          from: FROM,
          replyTo: REPLY_TO,
          to: normalizedEmail,
          subject: WELCOME_BACK_SUBJECT,
          html: buildWelcomeBackHtml({
            unsubscribeUrl,
            preferencesUrl,
            firstName: normalizedFirstName ?? prior.first_name ?? undefined,
          }),
        })
        return NextResponse.json({ ok: true }, { status: 200 })
      }
      // Already on this list: no second welcome email. The one-tap join page
      // from an email letter shows the reader a friendly "already on the list".
      if (prior && Array.isArray(prior.tags) && prior.tags.includes(TAG)) {
        return NextResponse.json({ ok: true, alreadySubscribed: true }, { status: 200 })
      }
      // An existing contact being added here: if they left this list before,
      // they get "Welcome back" in place of the first welcome. A brand new
      // contact never queries it.
      if (prior) returning = await leftThisListBefore(getSupabaseAdmin(), normalizedEmail, 'infinite_game')
    } catch (err) {
      const m = err instanceof Error ? err.message : 'Unknown error'
      console.error('igos-subscribe opt-out check error:', m)
    }

    try {
      await applySupabaseMirror({ email: normalizedEmail, firstName: normalizedFirstName, source: sourceForm })
    } catch (err) {
      const m = err instanceof Error ? err.message : 'Unknown error'
      console.error('igos-subscribe supabase mirror error:', m)
    }

    await recordSignup({ email: normalizedEmail, firstName: normalizedFirstName, source: sourceForm, attribution })

    const resend = new Resend(RESEND_API_KEY)

    // This form cannot prove who typed the address, so it never takes down a
    // leave (src/lib/resend-segments.ts). It logs a failure and never blocks.
    await addToSegment(SEGMENT, { email: normalizedEmail, firstName: normalizedFirstName })

    try {
      const token = signEmailToken(normalizedEmail)
      const unsubscribeUrl = `${SITE_URL}/unsubscribe?email=${encodeURIComponent(normalizedEmail)}&token=${token}`
      const preferencesUrl = `${SITE_URL}/preferences?email=${encodeURIComponent(normalizedEmail)}&token=${signExpiringToken(normalizedEmail)}`
      const leaveUrl = `${SITE_URL}/updates/leave?email=${encodeURIComponent(normalizedEmail)}&token=${token}`
      const welcomeOpts = { unsubscribeUrl, preferencesUrl, leaveUrl, email: normalizedEmail, firstName: normalizedFirstName }
      await resend.emails.send({
        from: FROM,
        replyTo: REPLY_TO,
        to: normalizedEmail,
        subject: returning ? LIST_WELCOME_BACK_SUBJECT : WELCOME_SUBJECT,
        html: returning ? buildListWelcomeBackHtml(welcomeOpts) : buildWelcomeHtml(welcomeOpts),
        headers: leaveHeaders(SITE_URL, normalizedEmail, 'infinite_game'),
      })
    } catch (err) {
      const m = err instanceof Error ? err.message : 'Unknown error'
      console.error('igos-subscribe welcome send error:', m)
    }

    return NextResponse.json({ ok: true }, { status: 200 })
  } catch (err) {
    const m = err instanceof Error ? err.message : 'Unknown error'
    console.error('igos-subscribe error:', m)
    return NextResponse.json(
      { error: 'Something went wrong.' },
      { status: 500 }
    )
  }
}
