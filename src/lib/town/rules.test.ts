import { describe, expect, it } from 'vitest'
import { COTTAGE, KINDS, WORDS, isKindId } from './kinds'
import { allLabels, checkReading, labelFor, needsCare, withArticle } from './label'
import { DOOR, connectionOf, doorDecision, textDecision } from './door'

describe('kinds', () => {
  it('holds 24 kinds plus the cottage, with unique ids', () => {
    expect(new Set(KINDS.map((k) => k.id)).size).toBe(24)
    expect(isKindId('cottage')).toBe(true)
    expect(isKindId('casino')).toBe(false)
  })

  it('has at least four kinds for rest and play', () => {
    expect(KINDS.filter((k) => k.family === 'rest' || k.family === 'play').length).toBeGreaterThanOrEqual(4)
  })

  it('no kind lists a word twice', () => {
    for (const k of KINDS) expect(new Set(k.words).size, k.id).toBe(k.words.length)
  })
})

describe('labels', () => {
  it('every possible label is plain lowercase words, and few enough for a person to read', () => {
    const labels = allLabels()
    expect(labels.length).toBeLessThan(500)
    for (const l of labels) expect(l).toMatch(/^[a-z]+( [a-z]+){0,2}$/)
  })

  // The Fable audit of 2026-12-27 found each of these in the first list.
  it.each([
    'shady playground', 'shady schoolhouse', 'slow schoolhouse', 'slow reading room', 'leather playground', 'leather dance hall',
    'leather barn', 'barbecue barn', 'soup kitchen', 'cat sewing room', 'horse workshop', 'sunday schoolhouse', 'fossil dance hall', 'glass bakery', 'dog kitchen',
  ])('can never say "%s"', (label) => {
    expect(allLabels()).not.toContain(label)
  })

  it('takes a sure reading whose parts are all on the lists', () => {
    expect(checkReading({ kind: 'workshop', word: 'guitar', noun: 'workshop', sure: true })).toEqual({ kind: 'workshop', label: 'guitar workshop' })
    expect(checkReading({ kind: 'river-bench', word: null, noun: 'river bench', sure: true })).toEqual({ kind: 'river-bench', label: 'river bench' })
  })

  it.each(['vote smith', 'dog', 5, undefined, {}])('leaves off a word its kind does not hold: %j', (word) => {
    expect(checkReading({ kind: 'long-table', word, noun: 'kitchen', sure: true })).toEqual({ kind: 'long-table', label: 'kitchen' })
  })

  it('never says a word twice', () => {
    expect(labelFor('river bench', 'river')).toBe('river bench')
    expect(labelFor('long table', 'breakfast')).toBe('breakfast table')
    expect(labelFor('boat dock', 'fishing')).toBe('fishing dock')
    expect(labelFor('boat dock', null)).toBe('boat dock')
  })

  it.each([
    ['unsure', { kind: 'workshop', word: 'guitar', noun: 'workshop', sure: false }],
    ['unknown kind', { kind: 'casino', word: null, noun: 'casino', sure: true }],
    ['a noun from another kind', { kind: 'workshop', word: null, noun: 'bakery', sure: true }],
    ['an inherited object key', { kind: 'constructor', word: null, noun: 'constructor', sure: true }],
    ['not an object', 'guitar workshop'],
    ['null', null],
    ['sure as a string', { kind: 'workshop', word: 'guitar', noun: 'workshop', sure: 'true' }],
  ])('gives the cottage for %s', (_name, reading) => {
    expect(checkReading(reading)).toEqual({ kind: COTTAGE.id, label: COTTAGE.nouns[0] })
  })

  it('puts the right article in front', () => {
    expect(withArticle('guitar workshop')).toBe('a guitar workshop')
    expect(withArticle('orchard')).toBe('an orchard')
    expect(withArticle('ukulele workshop')).toBe('a ukulele workshop')
    expect(withArticle('herb garden')).toBe('an herb garden')
  })

  it('hears danger only as a plain true', () => {
    expect(needsCare({ care: true })).toBe(true)
    for (const v of [{ care: 'true' }, { care: false }, {}, null, 'care']) expect(needsCare(v)).toBe(false)
  })

  it('gives the reader every word once', () => {
    expect(new Set(WORDS).size).toBe(WORDS.length)
  })
})

describe('the door', () => {
  const open = { switchOn: true, visitorToday: 0, today: 0, lastMinute: 0 }

  it('checks the text before anything is counted', () => {
    expect(textDecision('I bake bread')).toBe('ok')
    expect(textDecision('   ')).toBe('empty')
    expect(textDecision('a'.repeat(DOOR.maxLength + 1))).toBe('long')
  })

  it('reads an ordinary answer', () => {
    expect(doorDecision(open)).toEqual({ act: 'read' })
  })

  it('refuses when the switch is off and past one visitor\'s limit', () => {
    expect(doorDecision({ ...open, switchOn: false })).toEqual({ act: 'refuse', why: 'closed' })
    expect(doorDecision({ ...open, visitorToday: DOOR.perVisitorPerDay })).toEqual({ act: 'refuse', why: 'visitor' })
  })

  it('never lets one visitor trip the switch', () => {
    expect(doorDecision({ ...open, visitorToday: DOOR.perVisitorPerDay, lastMinute: DOOR.floodPerMinute })).toEqual({ act: 'refuse', why: 'visitor' })
  })

  it('gives a cottage without reading once the day\'s reading is spent, then stops for the day', () => {
    expect(doorDecision({ ...open, today: DOOR.readsPerDay })).toEqual({ act: 'cottage' })
    expect(doorDecision({ ...open, today: DOOR.placesPerDay })).toEqual({ act: 'refuse', why: 'full' })
  })

  it('trips the switch on a flood, before anything else is spent', () => {
    expect(doorDecision({ ...open, lastMinute: DOOR.floodPerMinute, today: DOOR.placesPerDay })).toEqual({ act: 'trip' })
  })

  it('counts a whole home connection as one', () => {
    expect(connectionOf('203.0.113.9')).toBe('203.0.113.9')
    expect(connectionOf('::ffff:203.0.113.9')).toBe('203.0.113.9')
    const home = connectionOf('2001:db8:85a3:12::1')
    expect(connectionOf('2001:0db8:85a3:0012:ffff:1:2:3')).toBe(home)
    expect(connectionOf('2001:DB8:85a3:12:9::')).toBe(home)
    expect(connectionOf('2001:db8:85a3:13::1')).not.toBe(home)
    expect(connectionOf('2001:db8::1')).toBe('2001:db8:0:0::/64')
  })
})
