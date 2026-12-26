import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { browserSaysNo, chooseAnalytics, forgetVisit, isAnalyticsOff } from './visitor-choice'
import { scrubAnalyticsEvent } from './no-track'
import { readFirstTouch, rememberFirstTouch } from './client-attribution'

// The privacy page's off switch and Global Privacy Control. Mirror of the
// lanebelone and IGOS copies. Keep byte-identical.

class Store {
  m = new Map<string, string>()
  get length() { return this.m.size }
  key(i: number) { return [...this.m.keys()][i] ?? null }
  getItem(k: string) { return this.m.get(k) ?? null }
  setItem(k: string, v: string) { this.m.set(k, String(v)) }
  removeItem(k: string) { this.m.delete(k) }
}

let local: Store
let session: Store
let expired: string[]

beforeEach(() => {
  local = new Store()
  session = new Store()
  expired = []
  vi.stubGlobal('localStorage', local)
  vi.stubGlobal('sessionStorage', session)
  vi.stubGlobal('navigator', {})
  vi.stubGlobal('window', { location: { hostname: 'www.example.org' } })
  vi.stubGlobal('document', {
    get cookie() { return 'ph_abc_posthog=1; theme=dark' },
    set cookie(v: string) { expired.push(v) },
  })
})
afterEach(() => { vi.unstubAllGlobals() })

describe('the visitor choice', () => {
  it('leaves analytics on until someone says otherwise', () => {
    expect(isAnalyticsOff()).toBe(false)
    expect(scrubAnalyticsEvent({ event: '$pageview' })).not.toBeNull()
  })

  it('turns off, and back on', () => {
    expect(chooseAnalytics(false)).toBe(true)
    expect(isAnalyticsOff()).toBe(true)
    expect(chooseAnalytics(true)).toBe(true)
    expect(isAnalyticsOff()).toBe(false)
  })

  it('honors Global Privacy Control with no click, and a click cannot override it', () => {
    vi.stubGlobal('navigator', { globalPrivacyControl: true })
    expect(browserSaysNo()).toBe(true)
    expect(isAnalyticsOff()).toBe(true)
    chooseAnalytics(true)
    expect(isAnalyticsOff()).toBe(true)
  })

  it('clears what was kept about the visit and nothing else', () => {
    for (const k of ['first_touch', 'pdf_download', 'ph_abc_posthog', '__ph_opt_in_out_abc', 'cart']) local.setItem(k, '1')
    for (const k of ['kingdom_attribution', 'first_touch', 'ph_ai_referral_fired', 'draft']) session.setItem(k, '1')
    forgetVisit()
    expect([...local.m.keys()]).toEqual(['cart'])
    expect([...session.m.keys()]).toEqual(['draft'])
    expect(expired.length).toBe(2)
    expect(expired.every((c) => c.startsWith('ph_abc_posthog=; Max-Age=0'))).toBe(true)
    expect(expired[1]).toContain('domain=.example.org')
  })

  it('keeps no first touch and sends no event, replay included, while off', () => {
    chooseAnalytics(false)
    rememberFirstTouch({ utm_source: 'pdf' })
    expect(readFirstTouch()).toEqual({})
    expect(scrubAnalyticsEvent({ event: '$pageview' })).toBeNull()
    expect(scrubAnalyticsEvent({ event: '$snapshot' })).toBeNull()
  })

  it('says so when the browser will not keep the answer', () => {
    vi.stubGlobal('localStorage', { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } })
    expect(chooseAnalytics(false)).toBe(false)
    expect(isAnalyticsOff()).toBe(false)
  })
})
