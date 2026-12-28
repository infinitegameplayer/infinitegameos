// The town's two everyday calls: see it, and answer the question. The sentence
// is read once and never stored or logged.

import { NextRequest, NextResponse } from 'next/server'
import { refuseBots } from '@/lib/bot-guard'
import { answer, townView } from '@/lib/town/server'

const STATUS = { closed: 503, unavailable: 503, visitor: 429, full: 503, empty: 400, long: 400 } as const
const MAX_BODY = 4_000

export async function GET(req: NextRequest) {
  try {
    return NextResponse.json(await townView(req.nextUrl.searchParams.get('beside')), {
      headers: { 'Cache-Control': 'public, s-maxage=20, stale-while-revalidate=60', 'X-Robots-Tag': 'noindex' },
    })
  } catch (err) {
    console.error(err instanceof Error ? err.message : 'town: view failed')
    return NextResponse.json({ places: [], total: 0, open: false }, { status: 503 })
  }
}

export async function POST(req: NextRequest) {
  const blocked = await refuseBots({ route: '/api/town' })
  if (blocked) return blocked

  let body: unknown
  try {
    const raw = await req.text()
    if (raw.length > MAX_BODY) return NextResponse.json({ ok: false, why: 'long' }, { status: 400 })
    body = JSON.parse(raw)
  } catch {
    return NextResponse.json({ ok: false, why: 'empty' }, { status: 400 })
  }

  // Vercel sets x-real-ip to the connecting address, over any value sent to it.
  const ip = req.headers.get('x-real-ip')?.trim() || null
  const result = await answer(body, ip)
  return NextResponse.json(result, { status: result.ok ? 200 : STATUS[result.why] })
}
