import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { TOWN_PICTURE, cardPicture } from './contract'
import { COTTAGE, KINDS } from './kinds'

const root = process.cwd()
const art = readFileSync(join(root, 'src/components/town/art/art.html'), 'utf8')

describe('the pictures', () => {
  it.each([...KINDS.map((k) => k.id), COTTAGE.id])('%s has a drawing and a light card picture', (id) => {
    expect(art).toContain(`id="place-${id}"`)
    const file = join(root, 'public', cardPicture(id))
    expect(existsSync(file)).toBe(true)
    // Some message apps skip a link picture past a few hundred KB.
    expect(statSync(file).size).toBeLessThan(250_000)
  })

  it('has a light picture of the whole town for the main link', () => {
    expect(statSync(join(root, 'public', TOWN_PICTURE)).size).toBeLessThan(250_000)
  })

  it('has the land and the open lot', () => {
    for (const id of ['land', 'lot-open', 'tw-grain']) expect(art).toContain(`id="${id}"`)
  })
})
