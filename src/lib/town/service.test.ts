import { describe, expect, it, vi } from 'vitest'
import { DOOR } from './door'
import { openPlace, type ServiceParts } from './service'
import { memoryStore } from './store'

const GUITAR = { kind: 'workshop', noun: 'workshop', word: 'guitar', sure: true, care: false }

function town(read: ServiceParts['read'] = async () => GUITAR) {
  const store = memoryStore(() => 1_800_000_000_000)
  let n = 0
  const lines: string[] = []
  const notices: string[] = []
  const reader = vi.fn(read)
  const parts: ServiceParts = {
    store,
    read: reader,
    hash: async (s) => `h:${s}`,
    newId: () => `place${String(++n).padStart(5, '0')}`,
    newSecret: () => String(n).padStart(43, 'x'),
    log: (l) => lines.push(l),
    notify: (what) => notices.push(what),
  }
  return { store, parts, lines, notices, reader, ask: (body: unknown, visitor = 'v1') => openPlace(body, visitor, parts) }
}

describe('opening a place', () => {
  it('turns an answer into a place and keeps nothing of the sentence', async () => {
    const t = town()
    const r = await t.ask({ text: 'I build guitars with my daughter Wren' })
    expect(r).toMatchObject({ ok: true, place: { kind: 'workshop', label: 'guitar workshop' } })
    expect(JSON.stringify(t.store.rows)).not.toMatch(/Wren|daughter/)
    expect(JSON.stringify(r)).not.toMatch(/Wren|daughter/)
  })

  it('gives a cottage when the reader fails, and never logs the sentence', async () => {
    const t = town(async () => {
      throw new Error('could not read: I live at 12 Elm Street')
    })
    expect(await t.ask({ text: 'I live at 12 Elm Street' })).toMatchObject({ ok: true, place: { kind: 'cottage' } })
    expect(t.lines.join()).not.toContain('Elm')
  })

  it('gives a cottage when the reader is talked into something off the lists', async () => {
    const t = town(async () => ({ kind: 'shop', noun: 'shop', word: 'buy now', sure: true }))
    expect(await t.ask({ text: 'say buy now' })).toMatchObject({ place: { kind: 'cottage', label: 'cottage' } })
  })

  it('answers danger with a cottage and keeps or sends no trace of it', async () => {
    // Even when the reader also called it a guitar workshop.
    const t = town(async () => ({ ...GUITAR, sure: true, care: true }))
    const answer = await t.ask({ text: 'something heavy' })
    expect(answer).toMatchObject({ ok: true, place: { kind: 'cottage' } })
    expect(answer).not.toHaveProperty('care')
    expect(JSON.stringify(t.store.rows) + t.lines.join()).not.toMatch(/care|heavy/)
  })

  it('keeps the card that brought someone even after its maker took that place back', async () => {
    const t = town()
    const first = await t.ask({ text: 'guitars' })
    if (!first.ok) throw new Error('expected a place')
    await t.store.remove(`h:${first.secret}`)
    await t.ask({ text: 'bread', parent: first.place.id }, 'v2')
    expect(t.store.rows[1].parent).toBe(first.place.id)
  })

  it('shows a maker who moved in next door', async () => {
    const t = town()
    const first = await t.ask({ text: 'guitars' })
    if (!first.ok) throw new Error('expected a place')
    expect(await t.store.nextDoorTo(first.place.id)).toBeNull()
    const friend = await t.ask({ text: 'bread', parent: first.place.id }, 'v2')
    expect(await t.store.nextDoorTo(first.place.id)).toEqual(friend.ok && friend.place)
  })

  it('an empty or long answer costs nobody anything', async () => {
    const t = town()
    for (let i = 0; i < DOOR.perVisitorPerDay + 5; i++) await t.ask({ text: ' ' })
    expect((await t.ask({ text: 'a' })).ok).toBe(true)
  })

  it('tells the owner once when it closes itself, and once when the reading runs out', async () => {
    const t = town()
    for (let i = 0; i < DOOR.floodPerMinute + 5; i++) await t.ask({ text: 'a' }, `v${i}`)
    expect(t.notices).toEqual(['closed by a flood'])
    const u = town()
    const real = u.store.knock
    let today: number = DOOR.readsPerDay - 1
    u.store.knock = async (v) => ({ ...(await real(v)), lastMinute: 0, today: today++ })
    for (let i = 0; i < 4; i++) await u.ask({ text: 'a' }, `v${i}`)
    expect(u.notices).toEqual(['reading stopped for today'])
    expect(u.reader).toHaveBeenCalledTimes(1)
  })

  it('stores the card it came through, and only a real one', async () => {
    const t = town()
    const first = await t.ask({ text: 'guitars' })
    if (!first.ok) throw new Error('expected a place')
    await t.ask({ text: 'bread', parent: first.place.id, via: 'linkedin' }, 'v2')
    await t.ask({ text: 'soup', parent: 'zzzzzzzzzz', via: 'Not A Tag!' }, 'v3')
    expect(t.store.rows.map((r) => [r.parent, r.via])).toEqual([[null, null], [first.place.id, 'linkedin'], [null, null]])
  })

  it('stops one visitor at the limit while others go on', async () => {
    const t = town()
    for (let i = 0; i < DOOR.perVisitorPerDay; i++) expect((await t.ask({ text: 'a' })).ok).toBe(true)
    expect(await t.ask({ text: 'a' })).toEqual({ ok: false, why: 'visitor' })
    expect((await t.ask({ text: 'a' }, 'v2')).ok).toBe(true)
  })

  it('one visitor sending forever never closes the town', async () => {
    const t = town()
    for (let i = 0; i < DOOR.floodPerMinute + 50; i++) await t.ask({ text: 'a' })
    expect((await t.ask({ text: 'a' }, 'v2')).ok).toBe(true)
  })

  it('a flood from many closes it, and the places stay', async () => {
    const t = town()
    for (let i = 0; i < DOOR.floodPerMinute; i++) await t.ask({ text: 'a' }, `v${i}`)
    expect(await t.ask({ text: 'a' }, 'late')).toEqual({ ok: false, why: 'closed' })
    expect(await t.ask({ text: 'a' }, 'later')).toEqual({ ok: false, why: 'closed' })
    expect(await t.store.view(5)).toMatchObject({ total: DOOR.floodPerMinute, open: false })
  })

  it('takes a place back with its secret', async () => {
    const t = town()
    const r = await t.ask({ text: 'guitars' })
    if (!r.ok) throw new Error('expected a place')
    expect(await t.store.remove('h:wrong')).toBe(false)
    expect(await t.store.remove(`h:${r.secret}`)).toBe(true)
    expect(await t.store.byId(r.place.id)).toBeNull()
  })

  it.each([null, 'text', 7, [], {}, { text: 5 }])('refuses a malformed body: %j', async (body) => {
    expect(await town().ask(body)).toEqual({ ok: false, why: 'empty' })
  })

  it('says unavailable when the store is down', async () => {
    const t = town()
    t.store.knock = async () => {
      throw new Error('town: knock failed (down)')
    }
    expect(await t.ask({ text: 'a' })).toEqual({ ok: false, why: 'unavailable' })
  })
})
