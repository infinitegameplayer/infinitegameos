// How a form post is judged before anything is sent (Form Architecture Codex,
// Field schema conventions, 2026-12-29). A suspected post used to be dropped
// and told it was sent, so a real person whose password manager filled the
// hidden field was lost without a trace. Now it is held: saved, sent to Lane
// marked as possible spam, and nothing goes to the address that was typed.
//
// Safe to import in the browser: the forms read HELD_MESSAGE from here.
// Mirror across the three sites (form-screen.test.ts runs in each).

// King-ruled 2026-12-29.
export const HELD_MESSAGE = 'Thank you, this reached us. A person will read it before anything is sent.'
export const TOO_QUICK_MESSAGE = 'That was quick. Please wait a few seconds, then send the form again.'
export const TOO_QUICK_STATUS = 422

const MIN_FILL_MS = 1500

export type Screening =
  | { verdict: 'clear' }
  // saved and shown to Lane, nothing sent to the address and no list joined
  | { verdict: 'held'; why: string }
  // refused with TOO_QUICK_MESSAGE, and the form keeps what was typed
  | { verdict: 'too-quick' }
  // a filled trap and no times at all, which the real forms never send
  | { verdict: 'drop' }

const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

// Both times come from the visitor's own clock and are only ever compared with
// each other, so a phone running fast or slow is never taken for a script.
export function screenPost(post: { honeypot?: unknown; openedAt?: unknown; sentAt?: unknown }): Screening {
  const trapFilled = typeof post.honeypot === 'string' && post.honeypot.trim().length > 0
  const { openedAt, sentAt } = post
  if (trapFilled && openedAt == null && sentAt == null) return { verdict: 'drop' }
  if (isTime(openedAt) && isTime(sentAt)) {
    const filledFor = sentAt - openedAt
    if (filledFor >= 0 && filledFor < MIN_FILL_MS) return { verdict: 'too-quick' }
    if (trapFilled) return { verdict: 'held', why: 'the hidden field was filled' }
    // the clock was corrected while the form was open
    if (filledFor < 0) return { verdict: 'held', why: 'it was sent before it was opened, by its own clock' }
    return { verdict: 'clear' }
  }
  if (trapFilled) return { verdict: 'held', why: 'the hidden field was filled' }
  return { verdict: 'held', why: 'it did not say when the form was opened and sent' }
}
