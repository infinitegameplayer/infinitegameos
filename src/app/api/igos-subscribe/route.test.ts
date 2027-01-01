import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.hoisted(() => {
  process.env.RESEND_API_KEY = 'test-key'
  process.env.UNSUBSCRIBE_SECRET = 'test-secret'
  process.env.RESEND_AUDIENCE_INFINITE_GAME_ID = 'aud'
})

const send = vi.fn(async () => ({}))
const add = vi.fn(async (_ref: { audienceName: string }, _person: { email: string }) => {})
let leftOutside = false
let prior: { unsubscribed: boolean; first_name: string | null; tags: string[] } | null = null
const insert = vi.fn(async (_row: Record<string, unknown>): Promise<{ error: Error | null }> => ({ error: null }))

vi.mock('@/lib/bot-guard', () => ({ refuseBots: async () => null }))
vi.mock('resend', () => ({
  Resend: class {
    emails = { send }
  },
}))
vi.mock('@/lib/resend-segments', () => ({ addToSegment: (...a: Parameters<typeof add>) => add(...a), hasLeftEverything: async () => leftOutside }))
vi.mock('@/lib/unsubscribe-token', () => ({ signEmailToken: () => 't', signExpiringToken: () => 't' }))
vi.mock('@/lib/supabase', () => ({
  getSupabaseAdmin: () => ({
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: prior, error: null }) }) }),
      insert,
      update: () => ({ eq: async () => ({ error: null }) }),
    }),
  }),
}))

import { POST } from './route'

function post(body: Record<string, unknown>) {
  return POST(new Request('http://x/api/igos-subscribe', { method: 'POST', body: JSON.stringify({ ...(body.source ? {} : { openedAt: Date.now() - 5000, sentAt: Date.now() }), ...body }) }) as never)
}

beforeEach(() => {
  send.mockClear()
  add.mockClear()
  leftOutside = false
  insert.mockClear()
  prior = null
})

describe('igos-subscribe', () => {
  it('adds a new contact and sends the welcome email', async () => {
    const res = await post({ email: 'New@Example.com' })
    expect(await res.json()).toEqual({ ok: true })
    // the contact, then the sign-up's own row
    expect(insert).toHaveBeenCalledTimes(2)
    expect(send).toHaveBeenCalledTimes(1)
    expect(add.mock.calls.map(([ref, p]) => [ref.audienceName, p.email])).toEqual([['Infinite Game', 'new@example.com']])
  })

  it('records where a new sign-up came from, in a row nobody has to answer', async () => {
    await post({ email: 'new@example.com', attribution: { utm_source: 'podcast', utm_campaign: 'peru-2027', email: 'planted' } })
    const row = insert.mock.calls.map(([r]) => r).find((r) => r.form_id === 'igos-subscribe')
    expect(row).toMatchObject({ contact_email: 'new@example.com', processed: true })
    expect((row?.fields as Record<string, unknown>).attribution).toEqual({ utm_source: 'podcast', utm_campaign: 'peru-2027' })
  })

  it('still signs the reader up when that row cannot be saved', async () => {
    insert.mockImplementation(async (r) => ({ error: r.form_id ? new Error('down') : null }))
    const res = await post({ email: 'new@example.com', attribution: { utm_source: 'podcast' } })
    insert.mockImplementation(async () => ({ error: null }))
    expect(await res.json()).toEqual({ ok: true })
    expect(send).toHaveBeenCalledTimes(1)
  })

  it('sends the way back, not a re-add, to someone who left through their mail app', async () => {
    prior = { unsubscribed: false, first_name: null, tags: ['infinite_game_subscriber'] }
    leftOutside = true
    await post({ email: 'out@example.com' })
    expect((send.mock.calls[0] as unknown as [{ subject: string }])[0].subject).toBe('Want back in?')
    expect(add).not.toHaveBeenCalled()
  })

  it('does not add or re-welcome someone already on the list', async () => {
    prior = { unsubscribed: false, first_name: null, tags: ['infinite_game_subscriber'] }
    const res = await post({ email: 'on@example.com' })
    expect(await res.json()).toEqual({ ok: true, alreadySubscribed: true })
    expect(send).not.toHaveBeenCalled()
    expect(add).not.toHaveBeenCalled()
  })

  it('sends the welcome-back email, not a re-add, to an unsubscribed contact', async () => {
    prior = { unsubscribed: true, first_name: null, tags: ['infinite_game_subscriber'] }
    const res = await post({ email: 'out@example.com' })
    expect(await res.json()).toEqual({ ok: true })
    expect(send).toHaveBeenCalledTimes(1)
    expect((send.mock.calls[0] as unknown as [{ subject: string }])[0].subject).toBe('Want back in?')
    expect(add).not.toHaveBeenCalled()
  })

  it('asks a typed form posted inside the fill-time window to send again', async () => {
    const res = await post({ email: 'fast@example.com', openedAt: Date.now() })
    expect(res.status).toBe(422)
    expect(insert).not.toHaveBeenCalled()
    expect(send).not.toHaveBeenCalled()
  })

  // A suspected post is held for a person, never dropped (King-ruled 2026-12-29).
  it.each([
    ['a filled trap', { honeypot: 'https://x.example' }],
    ['a one-tap post with a filled trap', { honeypot: 'x', source: '/updates/join' }],
    ['a post with no send time', { sentAt: undefined }],
  ])('holds %s: saved, shown to Lane marked, nothing sent to the reader', async (_name, extra) => {
    const res = await post({ email: 'maybe@example.com', ...extra })
    expect(await res.json()).toEqual({ ok: true, status: 'held' })
    expect((insert.mock.calls[0] as unknown as [{ form_id: string; fields: Record<string, string> }])[0].fields.possibleSpam).toBeTruthy()
    expect(insert).toHaveBeenCalledTimes(1)
    expect(add).not.toHaveBeenCalled()
    expect(send).toHaveBeenCalledTimes(1)
    const note = (send.mock.calls[0] as unknown as [{ to: string; subject: string }])[0]
    expect(note.to).not.toBe('maybe@example.com')
    expect(note.subject).toMatch(/^\[Possible spam\]/)
  })

  it('puts the two unsubscribe headers on the welcome', async () => {
    await post({ email: 'new@example.com' })
    const mail = (send.mock.calls[0] as unknown as [{ headers: Record<string, string> }])[0]
    expect(mail.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click')
    expect(mail.headers['List-Unsubscribe']).toMatch(/^<https:\/\/www\.infinitegameos\.io\/api\/unsubscribe\/one-click\?/)
  })

  it('accepts a prefilled one-tap post that carries no openedAt', async () => {
    await post({ email: 'tap@example.com', source: '/updates/join' })
    expect(send).toHaveBeenCalledTimes(1)
  })
})
