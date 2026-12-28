// The one place this browser holds, under "town-place". Storage can be blocked,
// so every touch is guarded and a copy stays in memory for this visit.
import { PLACE_ID, type PublicPlace } from '@/lib/town/contract'

export type Held = PublicPlace & { secret: string }

const KEY = 'town-place'
const listeners = new Set<() => void>()
let memory: string | null = null

export function readHeld(): string | null {
  try {
    return window.localStorage.getItem(KEY) ?? memory
  } catch {
    return memory
  }
}

export function writeHeld(held: Held | null): void {
  memory = held ? JSON.stringify(held) : null
  try {
    if (memory) window.localStorage.setItem(KEY, memory)
    else window.localStorage.removeItem(KEY)
  } catch {
    // Blocked storage: the place lasts as long as this page does.
  }
  listeners.forEach((l) => l())
}

export function watchHeld(listener: () => void): () => void {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

export function parseHeld(raw: string | null): Held | null {
  if (!raw) return null
  try {
    const v = JSON.parse(raw) as Partial<Held> | null
    if (!v || typeof v.id !== 'string' || !PLACE_ID.test(v.id)) return null
    if (typeof v.kind !== 'string' || typeof v.label !== 'string' || typeof v.secret !== 'string') return null
    return { id: v.id, kind: v.kind, label: v.label, secret: v.secret }
  } catch {
    return null
  }
}
