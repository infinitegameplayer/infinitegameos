import { beforeEach, describe, expect, it, vi } from 'vitest'

// What each choice on the preference page does in Resend. Byte-identical on the
// three sites. Leaving one list, pausing and resuming move segments only; the
// one flag goes up for "leave everything" and comes down for a person's join.

const calls: string[] = []
let contact: { id: number; tags: string[]; unsubscribed: boolean; paused_until: string | null } | null = null
let leftOutside: boolean | null = false
let savedTags: string[] | null = null

vi.mock('@/lib/resend-segments', () => ({
  joinSegment: async (ref: { key: string }, _p: unknown, leave: { key: string }[]) =>
    void calls.push([`join ${ref.key}`, ...leave.map((x) => `not ${x.key}`)].join(', ')),
  addToSegment: async (ref: { key: string }) => void calls.push(`add ${ref.key}`),
  leaveSegment: async (ref: { key: string }) => void calls.push(`leave ${ref.key}`),
  leaveEverything: async () => void calls.push('flag up'),
  hasLeftEverything: async () => leftOutside,
  moveAddress: async () => void calls.push('move'),
}))
vi.mock('@/lib/ip-marker', () => ({ ipMarker: async () => null }))
vi.mock('@/lib/supabase', () => {
  const chain = {
    select: () => chain,
    eq: () => chain,
    maybeSingle: async () => ({ data: contact, error: null }),
    update: (row: { tags?: string[] }) => {
      if (row.tags) savedTags = row.tags
      return { eq: async () => ({ error: null }) }
    },
    insert: async () => ({ error: null }),
  }
  return { getSupabaseAdmin: () => ({ from: () => chain }) }
})

import { applyGlobalUnsubscribe, applyListResubscribe, applyListUnsubscribe, applyPause, applyResume, getContactMembership } from './email-lists'

const email = 'a@x.co'
beforeEach(() => {
  calls.length = 0
  leftOutside = false
  savedTags = null
  contact = { id: 1, tags: ['personal_subscriber', 'article_subscriber'], unsubscribed: false, paused_until: null }
})

describe('each choice, in Resend', () => {
  it('leaving one list touches that list alone', async () => {
    await applyListUnsubscribe({ email, listKey: 'personal' })
    expect(calls).toEqual(['leave personal'])
  })
  it('joining one list is a person asking, so it may take down a leave', async () => {
    await applyListResubscribe({ email, listKey: 'sqhq' })
    expect(calls).toEqual(['join sqhq'])
  })
  it('joining one more list keeps the ones already held', async () => {
    await applyListResubscribe({ email, listKey: 'sqhq' })
    expect(savedTags).toEqual(['personal_subscriber', 'article_subscriber', 'sqhq'])
  })
  for (const [how, setUp] of [
    ['on our pages', () => { contact!.unsubscribed = true }],
    ['through a mail app', () => { leftOutside = true }],
  ] as const) {
    it(`after leaving everything ${how}, one list switched on is one list`, async () => {
      contact!.tags.push('buyer')
      setUp()
      await applyListResubscribe({ email, listKey: 'articles' })
      expect(savedTags).toEqual(['article_subscriber', 'buyer'])
      expect(calls).toEqual(['join articles, not personal, not infinite_game, not sqhq'])
    })
  }
  it('leaving everything raises the flag', async () => {
    await applyGlobalUnsubscribe({ email })
    expect(calls).toEqual(['flag up'])
  })
  it('a pause leaves every segment and never raises the flag', async () => {
    await applyPause({ email })
    expect(calls).toEqual(['leave personal', 'leave articles', 'leave infinite_game', 'leave sqhq'])
  })
  it('a resume restores only the lists still held, and never takes the flag down', async () => {
    await applyResume({ email })
    expect(calls).toEqual(['add personal', 'add articles'])
  })
})

describe('the page reads a leave made outside it', () => {
  it('shows someone who left through their mail app as off', async () => {
    leftOutside = true
    expect((await getContactMembership(email)).unsubscribed).toBe(true)
  })
  it('an unreadable Resend changes nothing', async () => {
    leftOutside = null
    expect((await getContactMembership(email)).unsubscribed).toBe(false)
  })
})
