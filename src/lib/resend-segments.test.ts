import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// Leaving one list leaves the others on, and a leave made outside our pages is
// never undone by us. The stand-in below answers the way Resend answered a
// throwaway contact on 2026-12-29: one flag per person, segments kept apart,
// create updating a person it already knows, and errors returned, not thrown.

type Known = { unsubscribed: boolean; segments: Set<string> }
const people = new Map<string, Known>()
let down = false
let usedKey: string | undefined
const missing = { data: null, error: { name: 'not_found', message: 'Contact not found' } }
const broken = { data: null, error: { name: 'application_error', message: 'down' } }

vi.mock('resend', () => ({
  Resend: class {
    constructor(key?: string) {
      usedKey = key
    }
    segments = { list: async () => ({ data: { data: [{ id: 'seg-named', name: 'Named' }] }, error: null }) }
    contacts = {
      create: async (p: { email: string; unsubscribed: boolean; segments: { id: string }[] }) => {
        if (down) return broken
        const k = people.get(p.email) ?? { unsubscribed: false, segments: new Set<string>() }
        k.unsubscribed = p.unsubscribed
        for (const s of p.segments) k.segments.add(s.id)
        people.set(p.email, k)
        return { data: { id: 'x' }, error: null }
      },
      update: async (p: { email: string; unsubscribed: boolean }) => {
        const k = people.get(p.email)
        if (!k) return missing
        k.unsubscribed = p.unsubscribed
        return { data: { id: 'x' }, error: null }
      },
      get: async (p: { email: string }) => {
        if (down) return broken
        const k = people.get(p.email)
        return k ? { data: { unsubscribed: k.unsubscribed }, error: null } : missing
      },
      remove: async (p: { email: string }) => (people.delete(p.email) ? { data: {}, error: null } : missing),
      segments: {
        add: async (p: { email: string; segmentId: string }) => {
          const k = people.get(p.email)
          if (!k || p.segmentId === 'gone') return missing
          k.segments.add(p.segmentId)
          return { data: {}, error: null }
        },
        remove: async (p: { email: string; segmentId: string }) =>
          people.get(p.email)?.segments.delete(p.segmentId) ? { data: {}, error: null } : missing,
      },
    }
  },
}))

import { addToSegment, hasLeftEverything, joinSegment, leaveEverything, leaveSegment, moveAddress } from './resend-segments'

const A = { audienceName: 'A', audienceEnv: 'TEST_SEGMENT_A' }
const B = { audienceName: 'B', audienceEnv: 'TEST_SEGMENT_B' }
const see = (email: string) => {
  const k = people.get(email)
  return k ? { off: k.unsubscribed, in: [...k.segments].sort() } : null
}
const put = (email: string, unsubscribed: boolean, ...segments: string[]) => people.set(email, { unsubscribed, segments: new Set(segments) })
let errors: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  people.clear()
  down = false
  process.env.TEST_SEGMENT_A = 'a'
  process.env.TEST_SEGMENT_B = 'b'
  errors = vi.spyOn(console, 'error').mockImplementation(() => {})
  errors.mockClear()
})

describe('leaving', () => {
  it('one list leaves the others on', async () => {
    put('p@x.co', false, 'a', 'b')
    await leaveSegment(A, 'p@x.co')
    expect(see('p@x.co')).toEqual({ off: false, in: ['b'] })
  })
  it('a list the person is not on is quiet', async () => {
    put('p@x.co', false, 'b')
    await leaveSegment(A, 'p@x.co')
    await leaveSegment(A, 'nobody@x.co')
    expect(see('p@x.co')).toEqual({ off: false, in: ['b'] })
    expect(errors).not.toHaveBeenCalled()
  })
  it('everything raises the one flag', async () => {
    put('p@x.co', false, 'a', 'b')
    await leaveEverything('p@x.co')
    expect(see('p@x.co')?.off).toBe(true)
  })
})

describe('joining', () => {
  it('a proven press adds the list and takes the flag down', async () => {
    put('p@x.co', true, 'b')
    await joinSegment(A, { email: 'p@x.co' })
    expect(see('p@x.co')).toEqual({ off: false, in: ['a', 'b'] })
  })
  it('coming back to one list after leaving everything brings back that one', async () => {
    put('p@x.co', true, 'a', 'b')
    await joinSegment(A, { email: 'p@x.co' }, [B])
    expect(see('p@x.co')).toEqual({ off: false, in: ['a'] })
  })
  it('a segment Resend cannot find never takes a leave down', async () => {
    put('p@x.co', true, 'b')
    process.env.TEST_SEGMENT_A = 'gone'
    await addToSegment(A, { email: 'p@x.co' })
    expect(see('p@x.co')).toEqual({ off: true, in: ['b'] })
  })
  it('our own act adds the list and never touches a leave', async () => {
    put('p@x.co', true, 'b')
    await addToSegment(A, { email: 'p@x.co' })
    expect(see('p@x.co')).toEqual({ off: true, in: ['a', 'b'] })
  })
  it('both add a person Resend has never seen', async () => {
    await joinSegment(A, { email: 'one@x.co' })
    await addToSegment(B, { email: 'two@x.co' })
    expect(see('one@x.co')).toEqual({ off: false, in: ['a'] })
    expect(see('two@x.co')).toEqual({ off: false, in: ['b'] })
  })
  it('finds the segment by name when the env var is unset', async () => {
    await joinSegment({ audienceName: 'Named', audienceEnv: 'TEST_SEGMENT_UNSET' }, { email: 'p@x.co' })
    expect(see('p@x.co')?.in).toEqual(['seg-named'])
  })
})

describe('the key', () => {
  afterEach(() => vi.unstubAllEnvs())
  it('is the lists key, since the sending key cannot touch a contact', async () => {
    vi.stubEnv('RESEND_API_KEY', 'sends')
    vi.stubEnv('RESEND_LISTS_KEY', 'lists')
    await hasLeftEverything('a@x.co')
    expect(usedKey).toBe('lists')
  })
  it('falls back to the sending key where no lists key is set', async () => {
    vi.stubEnv('RESEND_API_KEY', 'sends')
    vi.stubEnv('RESEND_LISTS_KEY', '')
    await hasLeftEverything('a@x.co')
    expect(usedKey).toBe('sends')
  })
  it('is read nowhere else on the site', () => {
    const files = (readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
    expect(files.filter((f) => readFileSync(join('src', f), 'utf8').includes('RESEND_LISTS_KEY'))).toEqual([join('lib', 'resend-segments.ts')])
  })
})

describe('reading a leave', () => {
  it('tells on, off, unknown to Resend and unreadable apart', async () => {
    put('on@x.co', false)
    put('off@x.co', true)
    expect(await hasLeftEverything('on@x.co')).toBe(false)
    expect(await hasLeftEverything('off@x.co')).toBe(true)
    expect(await hasLeftEverything('nobody@x.co')).toBe(false)
    down = true
    expect(await hasLeftEverything('on@x.co')).toBe(null)
  })
})

describe('an address change', () => {
  it('moves the lists and removes the old address', async () => {
    put('old@x.co', false, 'a', 'b')
    await moveAddress([A, B], 'old@x.co', 'new@x.co')
    expect(see('old@x.co')).toBe(null)
    expect(see('new@x.co')).toEqual({ off: false, in: ['a', 'b'] })
  })
  it('carries a leave to the new address', async () => {
    put('old@x.co', true, 'a')
    await moveAddress([A], 'old@x.co', 'new@x.co')
    expect(see('new@x.co')?.off).toBe(true)
  })
  it('carries a leave even while every list is paused', async () => {
    put('old@x.co', true)
    await moveAddress([], 'old@x.co', 'new@x.co')
    expect(see('new@x.co')).toEqual({ off: true, in: [] })
  })
  it('keeps the old address, and the leave it holds, when the new one cannot be made', async () => {
    put('old@x.co', true, 'a')
    down = true
    await moveAddress([A], 'old@x.co', 'new@x.co')
    expect(see('old@x.co')).toEqual({ off: true, in: ['a'] })
    expect(see('new@x.co')).toBe(null)
  })
  it('keeps a leave the new address already made', async () => {
    put('old@x.co', false, 'a')
    put('new@x.co', true)
    await moveAddress([A], 'old@x.co', 'new@x.co')
    expect(see('new@x.co')?.off).toBe(true)
  })
})

it('no other file on this site writes a contact, and none calls Audiences', () => {
  const files = (readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
  expect(files.length).toBeGreaterThan(20)
  const bad = files.filter((f) => {
    const text = readFileSync(join('src', f), 'utf8')
    if (/\.audiences\b|\baudienceId\b/.test(text)) return true
    return !f.endsWith('resend-segments.ts') && /\.contacts\.(create|update|remove|get|segments)\b/.test(text)
  })
  expect(bad).toEqual([])
})
