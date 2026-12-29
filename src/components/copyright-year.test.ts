import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

// A typed year goes wrong on January 1 with nothing to say so (2026-12-29).
const TYPED_YEAR = /(?:&copy;|\u00a9|\(c\)|copyright)\s*(?:\d{4}|\{['"`]?\d{4})/i

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) && !/\.test\./.test(e.name) ? [join(dir, e.name)] : [],
  )

describe('the copyright year', () => {
  it('the pattern finds a typed year', () => {
    expect(TYPED_YEAR.test('&copy; 2026 Lane Belone')).toBe(true)
    expect(TYPED_YEAR.test('&copy; <CopyrightYear /> Lane Belone')).toBe(false)
  })
  it('is typed nowhere in the source', () => {
    const typed = files(join(process.cwd(), 'src')).filter((f) => TYPED_YEAR.test(readFileSync(f, 'utf8')))
    expect(typed).toEqual([])
  })
  it('the footer shows it, and the build sets it', () => {
    expect(readFileSync(join(process.cwd(), 'src/components/Footer.tsx'), 'utf8')).toContain('&copy; <CopyrightYear />')
    expect(readFileSync(join(process.cwd(), 'next.config.ts'), 'utf8')).toContain('BUILD_YEAR: String(new Date().getFullYear())')
  })
})
