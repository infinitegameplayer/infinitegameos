import { describe, it, expect } from 'vitest'
import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

// A heavy picture makes a phone wait. Nothing over 750 KB ships from public/;
// save a big one again at a lower quality or a smaller size under the same name.
// Mirror across the three sites.
const LIMIT = 750_000

const pictures = (readdirSync('public', { recursive: true }) as string[])
  .filter((f) => /\.(png|jpe?g|webp|avif|gif|svg)$/i.test(f))
  .map((f) => ({ name: f.replace(/\\/g, '/'), bytes: statSync(join('public', f)).size }))

describe('picture weight', () => {
  it('finds the pictures, so an empty read never passes', () => {
    expect(pictures.length).toBeGreaterThan(5)
  })

  it('ships none over 750 KB', () => {
    expect(pictures.filter((p) => p.bytes > LIMIT).map((p) => `${p.name} ${p.bytes}`)).toEqual([])
  })
})
