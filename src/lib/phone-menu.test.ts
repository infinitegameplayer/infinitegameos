import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { watchOpenMenu } from './phone-menu'

// At 667 by 375 the last links sat below the fold and Tab went on behind the menu (2026-12-29).
const open = (inside: boolean) => {
  const doc = new EventTarget()
  const button = { focus: vi.fn() }
  const close = vi.fn()
  const stop = watchOpenMenu(doc, { contains: () => inside }, button, close)
  return { doc, button, close, stop }
}
const key = (k: string) => Object.assign(new Event('keydown'), { key: k })

describe('the open phone menu', () => {
  it('closes on Escape and gives focus back to the button', () => {
    const m = open(true)
    m.doc.dispatchEvent(key('Escape'))
    expect(m.close).toHaveBeenCalledOnce()
    expect(m.button.focus).toHaveBeenCalledOnce()
  })
  it('stays open for other keys and while focus is inside the header', () => {
    const m = open(true)
    m.doc.dispatchEvent(key('Tab'))
    m.doc.dispatchEvent(new Event('focusin'))
    expect(m.close).not.toHaveBeenCalled()
  })
  it('closes when focus leaves the header', () => {
    const m = open(false)
    m.doc.dispatchEvent(new Event('focusin'))
    expect(m.close).toHaveBeenCalledOnce()
    expect(m.button.focus).not.toHaveBeenCalled()
  })
  it('stops listening once closed', () => {
    const m = open(false)
    m.stop()
    m.doc.dispatchEvent(new Event('focusin'))
    m.doc.dispatchEvent(key('Escape'))
    expect(m.close).not.toHaveBeenCalled()
  })
  it('scrolls when it is taller than the screen, and says whether it is open', () => {
    const nav = readFileSync(join(process.cwd(), 'src/components/Nav.tsx'), 'utf8')
    expect(nav).toContain('usePhoneMenu(menuOpen, headerRef, buttonRef, closeMenu)')
    expect(nav).toContain('aria-expanded={menuOpen}')
    expect(nav).toContain('aria-controls="phone-menu"')
    expect(nav).toMatch(/id="phone-menu"[\s\S]{0,200}max-h-\[calc\(100dvh-4rem\)\] overflow-y-auto/)
  })
  it('hides its button on a wide screen', () => {
    const nav = readFileSync(join(process.cwd(), 'src/components/Nav.tsx'), 'utf8')
    // An inline display would win over md:hidden, which is how it once showed on desktop.
    const button = nav.slice(nav.indexOf('className="flex md:hidden"'), nav.indexOf('</button>'))
    expect(button).toContain('aria-label="Toggle menu"')
    expect(button.slice(0, button.indexOf('<span'))).not.toMatch(/display:/)
  })
})
