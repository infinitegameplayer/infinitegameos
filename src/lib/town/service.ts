// One answer, start to finish: the door, the reader, the lists, the store. All
// of it takes its parts as arguments, so the tests run the real chain.

import { PLACE_ID, VIA_TAG, type AnswerRequest, type AnswerResponse } from './contract'
import { DOOR, doorDecision, textDecision } from './door'
import { checkReading, cottage, needsCare } from './label'
import type { TownStore } from './store'

export const SECRET = /^[A-Za-z0-9_-]{43}$/

export type Notice = 'closed by a flood' | 'reading stopped for today'

export type ServiceParts = {
  store: TownStore
  // Returns whatever the model said. Never trusted: checkReading decides.
  read: (text: string) => Promise<unknown>
  hash: (secret: string) => Promise<string>
  newId: () => string
  newSecret: () => string
  log: (line: string) => void
  // Tells the owner. Fires once per event, and a failure here changes nothing.
  notify: (what: Notice) => void
}

const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined)

export async function openPlace(body: unknown, visitor: string, parts: ServiceParts): Promise<AnswerResponse> {
  const b = (typeof body === 'object' && body !== null ? body : {}) as Partial<Record<keyof AnswerRequest, unknown>>
  const text = str(b.text) ?? ''
  const shape = textDecision(text)
  if (shape !== 'ok') return { ok: false, why: shape }

  const { store } = parts
  try {
    const counts = await store.knock(visitor)
    const door = doorDecision(counts)
    if (door.act === 'refuse') return { ok: false, why: door.why }
    if (door.act === 'trip') {
      if (await store.trip()) {
        parts.log('town: closed by a flood; a person turns it back on')
        parts.notify('closed by a flood')
      }
      return { ok: false, why: 'closed' }
    }
    if (counts.today === DOOR.readsPerDay) {
      parts.log('town: reading stopped for today; new places open as cottages')
      parts.notify('reading stopped for today')
    }

    let placed = cottage()
    let care = false
    if (door.act === 'read') {
      try {
        const reading = await parts.read(text.trim())
        placed = checkReading(reading)
        care = needsCare(reading)
        // Never a drawn sign over a sentence like that, whatever else was read.
        if (care) placed = cottage()
      } catch (err) {
        // The visitor still gets a cottage. The sentence never reaches a log.
        parts.log(`town: reader failed (${err instanceof Error ? err.name : 'error'})`)
      }
    }

    const parentId = str(b.parent)
    const parent = parentId && PLACE_ID.test(parentId) && (await store.known(parentId)) ? parentId : null
    const via = str(b.via)
    const secret = parts.newSecret()
    const place = { id: parts.newId(), ...placed }
    await store.add({ ...place, parent, via: via && VIA_TAG.test(via) ? via : null, secretHash: await parts.hash(secret) })
    return { ok: true, place, secret, ...(care ? { care: true as const } : {}) }
  } catch (err) {
    parts.log(err instanceof Error ? err.message : 'town: failed')
    return { ok: false, why: 'unavailable' }
  }
}
