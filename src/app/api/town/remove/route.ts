// Takes a place back. The secret this browser was given is the only proof
// needed, and it travels in the body, never in an address.

import { NextRequest, NextResponse } from 'next/server'
import { refuseBots } from '@/lib/bot-guard'
import { removeBySecret } from '@/lib/town/server'

export async function POST(req: NextRequest) {
  const blocked = await refuseBots({ route: '/api/town/remove' })
  if (blocked) return blocked
  try {
    const body = (await req.json()) as { secret?: unknown } | null
    const ok = await removeBySecret(body?.secret)
    return NextResponse.json({ ok }, { status: ok ? 200 : 404 })
  } catch (err) {
    console.error(err instanceof Error && err.message.startsWith('town:') ? err.message : 'town: remove failed')
    return NextResponse.json({ ok: false }, { status: 503 })
  }
}
