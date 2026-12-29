// Unsubscribe handler for the IGOS welcome email and any future
// transactional surface that needs a manual unsubscribe link. Verifies
// the HMAC token, sets unsubscribed=true on the Supabase contact, and
// raises Resend's one unsubscribed flag, which stops every list. Mirror
// of the lanebelone /api/unsubscribe pattern.
//
// Acts only on a person's press of the page's button (Email Codex Section 12,
// press-only.ts): an automatic request changes nothing. The press passes the
// ordinary BotID check, which lets it through if BotID itself fails.

import { NextRequest, NextResponse } from 'next/server'
import { refuseBots } from '@/lib/bot-guard'
import { refuseAutomatic } from '@/lib/press-only'
import { leaveEverything } from '@/lib/resend-segments'
import { getSupabaseAdmin } from '@/lib/supabase'
import { verifyEmailToken } from '@/lib/unsubscribe-token'

export async function POST(req: NextRequest) {
  let body: { email?: string; token?: string; mode?: unknown }
  try {
    body = (await req.json()) as typeof body
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const token = typeof body?.token === 'string' ? body.token.trim() : ''

  if (!email || !token) {
    return NextResponse.json({ error: 'Missing email or token' }, { status: 400 })
  }

  if (!verifyEmailToken(email, token)) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 403 })
  }

  const refused = refuseAutomatic('/api/unsubscribe', body.mode)
  if (refused) return refused
  const blocked = await refuseBots({ route: '/api/unsubscribe' })
  if (blocked) return blocked

  const supabase = getSupabaseAdmin()
  try {
    const { error } = await supabase
      .from('contacts')
      .update({
        unsubscribed: true,
        unsubscribed_at: new Date().toISOString(),
      })
      .eq('email', email)
    if (error) throw error
  } catch (err) {
    const m = err instanceof Error ? err.message : 'Unknown error'
    console.error('igos unsubscribe supabase update error:', m)
    return NextResponse.json({ error: 'Update failed' }, { status: 500 })
  }

  // Best-effort: it logs a failure and never blocks the answer.
  await leaveEverything(email)

  return NextResponse.json({ ok: true })
}
