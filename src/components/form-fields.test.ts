import { describe, it, expect } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// Every field a person fills says its name to a screen reader, and every trap
// is marked so a password manager leaves it alone (Form Architecture Codex,
// Field schema conventions). A placeholder is not a label: it goes on typing.
// Mirror across the three sites.

const files = (readdirSync('src', { recursive: true }) as string[])
  .map((f) => join('src', f))
  .filter((f) => f.endsWith('.tsx'))

// The opening tag, read to its own closing bracket (a handler's => is inside braces).
function openingTag(src: string, at: number): string {
  let depth = 0
  for (let i = at; i < src.length; i++) {
    if (src[i] === '{') depth++
    else if (src[i] === '}') depth--
    else if (src[i] === '>' && depth === 0) return src.slice(at, i + 1)
  }
  return src.slice(at)
}

type Field = { where: string; tag: string; src: string; at: number }
const fields: Field[] = files.flatMap((f) => {
  const src = readFileSync(f, 'utf8')
  return [...src.matchAll(/<(input|textarea|select)\s/g)].map((m) => ({
    where: `${f}:${src.slice(0, m.index).split('\n').length}`,
    tag: openingTag(src, m.index),
    src,
    at: m.index,
  }))
})
const isTrap = (f: Field) => /name="website"/.test(f.tag)

function named({ tag, src, at }: Field): boolean {
  if (/\baria-label=/.test(tag)) return true
  const id = tag.match(/\bid=("[^"]+"|\{`[^`]+`\})/)?.[1]
  if (id && src.includes(`htmlFor=${id}`)) return true
  // inside a <label> that has not closed yet
  const before = src.slice(0, at)
  return before.lastIndexOf('<label') > before.lastIndexOf('</label>')
}

describe('form fields', () => {
  it('finds the fields, so an empty read never passes', () => {
    expect(fields.length).toBeGreaterThan(4)
    expect(fields.some(isTrap)).toBe(true)
  })

  it('names every field a person fills', () => {
    expect(fields.filter((f) => !isTrap(f) && !/type="hidden"/.test(f.tag) && !named(f)).map((f) => f.where)).toEqual([])
  })

  it('hides every trap from people and password managers', () => {
    const marks = ['tabIndex={-1}', 'autoComplete="off"', 'data-1p-ignore', 'data-lpignore="true"', 'data-bwignore', 'data-form-type="other"', 'aria-hidden="true"']
    expect(fields.filter(isTrap).flatMap((f) => marks.filter((m) => !f.tag.includes(m)).map((m) => `${f.where} ${m}`))).toEqual([])
  })
})
