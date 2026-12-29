// Turns what the answer reader returned into a kind and a label, or into the
// cottage. The reader's output is checked here in code, against the lists, and
// nothing it says is trusted: an answer that talks the reader into anything can
// still only produce a pair from kinds.ts.

import { COTTAGE, KINDS, kindById } from './kinds'

export type Placed = { kind: string; label: string }

// Nouns that read better shorter behind a word: 'breakfast table', 'fishing dock'.
const SHORTER: Readonly<Record<string, string>> = { 'long table': 'table', 'boat dock': 'dock' }

export function labelFor(noun: string, word: string | null): string {
  // 'river river bench': the plain noun says it already.
  if (!word || noun.split(' ').includes(word)) return noun
  return `${word} ${SHORTER[noun] ?? noun}`
}

export function cottage(): Placed {
  return { kind: COTTAGE.id, label: COTTAGE.nouns[0] }
}

export function checkReading(reading: unknown): Placed {
  if (typeof reading !== 'object' || reading === null) return cottage()
  const { kind: id, word, noun, sure } = reading as Record<string, unknown>
  if (sure !== true || typeof id !== 'string' || typeof noun !== 'string') return cottage()
  const kind = kindById(id)
  if (!kind || kind.id === COTTAGE.id || !kind.nouns.includes(noun)) return cottage()
  // A word this kind doesn't hold is left off. The place itself still fits.
  const fits = typeof word === 'string' && kind.words.includes(word)
  return { kind: kind.id, label: labelFor(noun, fits ? word : null) }
}

// True when the reader thought the person may be in danger. It is never stored
// or logged and the page never hears of it: the sentence becomes a cottage.
export function needsCare(reading: unknown): boolean {
  return typeof reading === 'object' && reading !== null && (reading as Record<string, unknown>).care === true
}

// Every label the page could ever show, for reading before launch.
export function allLabels(): string[] {
  const out = new Set<string>([COTTAGE.nouns[0]])
  for (const k of KINDS) for (const noun of k.nouns) for (const w of [null, ...k.words]) out.add(labelFor(noun, w))
  return [...out]
}

export function withArticle(label: string): string {
  const an = /^(?:[aeio]|herb\b|u(?!kulele))/.test(label)
  return `${an ? 'an' : 'a'} ${label}`
}
