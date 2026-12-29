// Answers the mail app's own unsubscribe button (src/lib/one-click.ts, Email
// Codex Section 12, rule 3). It acts only on a POST that carries
// List-Unsubscribe=One-Click and a valid signed token in the address. A GET, a
// HEAD or any other POST changes nothing, so a scanner opening the address
// never takes a reader off a list. No bot check and no refuseAutomatic: the
// sender is a machine by design.

import { NextRequest, NextResponse } from 'next/server'
import { applyGlobalUnsubscribe, applyListUnsubscribe } from '@/lib/email-lists'
import { isLeaveScope, verifyLeaveToken } from '@/lib/one-click'

export async function POST(req: NextRequest) {
  const q = req.nextUrl.searchParams
  const email = (q.get('email') ?? '').trim().toLowerCase()
  const scope = q.get('list') ?? ''
  const token = q.get('token') ?? ''

  let command: FormDataEntryValue | null = null
  try {
    command = (await req.formData()).get('List-Unsubscribe')
  } catch {
    // no form body, so not a mail app's button
  }
  if (command !== 'One-Click') return NextResponse.json({ error: 'Nothing to do' }, { status: 400 })
  if (!email || !isLeaveScope(scope) || !verifyLeaveToken(email, scope, token)) {
    return NextResponse.json({ error: 'Invalid link' }, { status: 403 })
  }

  const result = scope === 'all' ? await applyGlobalUnsubscribe({ email }) : await applyListUnsubscribe({ email, listKey: scope })
  if (!result.ok) return NextResponse.json({ error: 'Update failed' }, { status: 500 })
  return NextResponse.json({ ok: true })
}
