import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const state = vi.hoisted(() => ({ off: false, first: {} as Record<string, string> }))
vi.mock('@/lib/visitor-choice', () => ({ isAnalyticsOff: () => state.off }))
vi.mock('@/lib/client-attribution', () => ({ readFirstTouch: () => state.first }))

import { cleanSource, signupSource } from './signup-source'

function visit(search: string, referrer = '') {
  vi.stubGlobal('window', { location: { search, hostname: 'www.infinitegameos.io' } })
  vi.stubGlobal('document', { referrer })
}

beforeEach(() => {
  state.off = false
  state.first = {}
})
afterEach(() => vi.unstubAllGlobals())

describe('signupSource', () => {
  it('reads the tags on this visit and the host that linked here', () => {
    visit('?utm_source=podcast&utm_campaign=peru-2027', 'https://open.example.com/show?id=7')
    expect(signupSource()).toEqual({ utm_source: 'podcast', utm_campaign: 'peru-2027', referrer: 'open.example.com' })
  })
  it('falls back to the first visit when this one carries no tag', () => {
    state.first = { utm_source: 'li', utm_content: 'ep2', referrer: 'https://www.linkedin.com/feed/', fbclid: 'x' }
    visit('')
    expect(signupSource()).toEqual({ utm_source: 'li', utm_content: 'ep2', first_referrer: 'www.linkedin.com' })
  })
  it('never mixes two visits into one set of tags', () => {
    state.first = { utm_source: 'li', utm_content: 'ep2' }
    visit('?utm_source=podcast')
    expect(signupSource()).toEqual({ utm_source: 'podcast' })
  })
  it('sends nothing when analytics is off', () => {
    state.off = true
    visit('?utm_source=podcast', 'https://open.example.com/')
    expect(signupSource()).toBeUndefined()
  })
  it('sends nothing for a direct visit, and our own pages are no source', () => {
    visit('', 'https://www.infinitegameos.io/about')
    expect(signupSource()).toBeUndefined()
  })
})

describe('cleanSource', () => {
  it('keeps the known names as short strings', () => {
    expect(cleanSource({ utm_source: ' podcast ', utm_term: 'a'.repeat(999), email: 'x@example.com', utm_medium: 4 })).toEqual({
      utm_source: 'podcast',
      utm_term: 'a'.repeat(200),
    })
  })
  it('keeps nothing from anything else', () => {
    const others: unknown[] = [undefined, null, 'podcast', ['podcast'], {}, { constructor: 'x' }]
    expect(others.map(cleanSource)).toEqual(others.map(() => undefined))
  })
})
