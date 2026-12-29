import { describe, it, expect, vi, afterEach } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

// What a visitor types on /15-hour-week stays out of the session recorder and
// out of analytics. Two guards in TownLiving.tsx hold that, and this file goes
// red without either. Pattern: docs/solutions/keeping-typed-words-out-of-analytics.md

const { stopSessionRecording } = vi.hoisted(() => ({ stopSessionRecording: vi.fn() }))
vi.mock('server-only', () => ({}))
vi.mock('posthog-js', () => ({ default: { __loaded: true, stopSessionRecording } }))
// A server render runs no effects. Running them as they are declared reaches the
// recorder guard without a browser.
vi.mock('react', async (original) => ({
  ...(await original<typeof import('react')>()),
  useEffect: (effect: () => unknown) => void effect(),
}))

import TownLiving from './TownLiving'
import TownPage from './TownPage'
import { artKit } from './art-kit'

const render = () => renderToStaticMarkup(createElement(TownLiving, { lots: artKit().lots }))

afterEach(() => stopSessionRecording.mockClear())

describe('the 15-Hour Week keeps typed words private', () => {
  it('stops the session recorder when the page mounts', () => {
    render()
    expect(stopSessionRecording).toHaveBeenCalled()
  })

  it('keeps every typed field inside a ph-no-capture form', () => {
    const html = render()
    const forms = html.match(/<form\b[\s\S]*?<\/form>/g) ?? []
    const fields = /<(textarea|input|select)\b/g
    // the count first, so a page that renders no field never passes
    expect(html.match(fields)?.length).toBeGreaterThan(0)
    const guarded = forms.filter((f) => /^<form\b[^>]*class="[^"]*\bph-no-capture\b/.test(f))
    expect(guarded.join('').match(fields)?.length).toBe(html.match(fields)?.length)
  })
})

describe('the town door to One Alive Thing', () => {
  it('names itself apart from the site footer', () => {
    const html = renderToStaticMarkup(createElement(TownPage))
    expect(html).toContain('href="https://www.sidequesthq.co/one-alive-thing?from=igos-town"')
  })
})
