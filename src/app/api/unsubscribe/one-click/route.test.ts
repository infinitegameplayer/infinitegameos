import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'

const { listLeave, globalLeave } = vi.hoisted(() => ({
  listLeave: vi.fn(async () => ({ ok: true, status: 'unsubscribed' })),
  globalLeave: vi.fn(async () => ({ ok: true, status: 'unsubscribed-all' })),
}))
vi.mock('@/lib/email-lists', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/email-lists')>()),
  applyListUnsubscribe: listLeave,
  applyGlobalUnsubscribe: globalLeave,
}))
vi.mock('@/lib/supabase', () => ({ getSupabaseAdmin: () => ({}) }))

process.env.UNSUBSCRIBE_SECRET = 'test-secret'

import * as route from './route'
import { leaveHeaders } from '@/lib/one-click'

const SITE = 'https://www.example.com'
const addressFor = (email: string, scope: 'personal' | 'sqhq' | 'all') =>
  leaveHeaders(SITE, email, scope)['List-Unsubscribe'].slice(1, -1)

const press = (url: string, body: BodyInit | undefined = new URLSearchParams({ 'List-Unsubscribe': 'One-Click' })) =>
  route.POST(new NextRequest(url, { method: 'POST', body }))

beforeEach(() => {
  listLeave.mockClear()
  globalLeave.mockClear()
})

describe('the mail app unsubscribe button', () => {
  it('carries both headers, with an https address', () => {
    const h = leaveHeaders(SITE, 'Reader+tag@Example.com', 'personal')
    expect(h['List-Unsubscribe']).toMatch(/^<https:\/\/www\.example\.com\/api\/unsubscribe\/one-click\?.+>$/)
    expect(h['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click')
  })

  it('leaves the one list the email came from', async () => {
    const res = await press(addressFor('Reader+tag@Example.com', 'personal'))
    expect(res.status).toBe(200)
    expect(listLeave).toHaveBeenCalledWith({ email: 'reader+tag@example.com', listKey: 'personal' })
    expect(globalLeave).not.toHaveBeenCalled()
  })

  it('takes a multipart body too, which the standard also allows', async () => {
    const form = new FormData()
    form.set('List-Unsubscribe', 'One-Click')
    expect((await press(addressFor('reader@example.com', 'sqhq'), form)).status).toBe(200)
    expect(listLeave).toHaveBeenCalledTimes(1)
  })

  it('leaves everything when the email runs on a purchase', async () => {
    await press(addressFor('reader@example.com', 'all'))
    expect(globalLeave).toHaveBeenCalledWith({ email: 'reader@example.com' })
    expect(listLeave).not.toHaveBeenCalled()
  })

  it('changes nothing without the command, or on a GET or HEAD', async () => {
    const url = addressFor('reader@example.com', 'personal')
    expect((await press(url, new URLSearchParams({ mode: 'auto' }))).status).toBe(400)
    expect((await route.POST(new NextRequest(url, { method: 'POST' }))).status).toBe(400)
    expect('GET' in route || 'HEAD' in route).toBe(false)
    expect(listLeave).not.toHaveBeenCalled()
  })

  it('refuses a token made for another list, another person or nobody', async () => {
    const url = addressFor('reader@example.com', 'personal')
    expect((await press(url.replace('list=personal', 'list=all'))).status).toBe(403)
    expect((await press(url.replace('reader%40', 'other%40'))).status).toBe(403)
    expect((await press(url.replace(/token=.*/, 'token=abc'))).status).toBe(403)
    expect(listLeave).not.toHaveBeenCalled()
    expect(globalLeave).not.toHaveBeenCalled()
  })
})
