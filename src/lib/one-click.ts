// The unsubscribe button a mail app shows beside the sender's name (Email Codex
// Sections 12 and 13, RFC 8058). The mail app sends one POST from its own
// machine, so it works with no page, no press and no bot check. The signed token
// names the person and the list, and does not expire: Gmail may keep the
// button on an old email for months, and the worst a leaked one can do is leave
// a list the reader can rejoin.
//
// Resend adds these headers to a letter sent as a broadcast. Mail sent one at a
// time (welcomes and follow-ups) gets them here.
// Mirror across the three sites (one-click.test.ts runs in each).

import { createHmac, timingSafeEqual } from 'crypto'
import { getListByKey, type ListKey } from '@/lib/email-lists'

// 'all' is for the follow-ups a list leave would not stop: the emails after a
// purchase run on the purchase, and only leaving everything ends them.
export type LeaveScope = ListKey | 'all'

export function isLeaveScope(value: string): value is LeaveScope {
  return value === 'all' || getListByKey(value) !== undefined
}

export function signLeaveToken(email: string, scope: LeaveScope): string {
  const secret = process.env.UNSUBSCRIBE_SECRET
  if (!secret) throw new Error('UNSUBSCRIBE_SECRET env var is required for unsubscribe handling')
  return createHmac('sha256', secret).update(`one-click:${scope}:${email.trim().toLowerCase()}`).digest('hex').slice(0, 32)
}

export function verifyLeaveToken(email: string, scope: LeaveScope, token: string): boolean {
  if (!/^[0-9a-f]{32}$/.test(token)) return false
  return timingSafeEqual(Buffer.from(signLeaveToken(email, scope), 'hex'), Buffer.from(token, 'hex'))
}

// `site` is the www address: the mail app does not follow a redirect.
export function leaveHeaders(site: string, email: string, scope: LeaveScope): Record<string, string> {
  const q = new URLSearchParams({ email: email.trim().toLowerCase(), list: scope, token: signLeaveToken(email, scope) })
  return {
    'List-Unsubscribe': `<${site}/api/unsubscribe/one-click?${q}>`,
    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
  }
}
