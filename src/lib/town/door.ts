// What happens to an answer before anything reads it. The bot guard runs first
// and lets people through when it fails, so these limits stand on their own.
// The numbers are starting guesses (Jarvis, 2026-12-27, raised after the audit).

export const DOOR = {
  maxLength: 200,
  // Per address, and a family, an office or a phone carrier shares one.
  perVisitorPerDay: 30,
  // Past this the town still opens cottages, and no more is spent on reading.
  readsPerDay: 5_000,
  // Past this it opens nothing more until tomorrow, so a slow flood can't fill
  // the storage in a night.
  placesPerDay: 20_000,
  // More than this in one minute trips the off switch until a person turns it on.
  floodPerMinute: 300,
} as const

export type TextDecision = 'ok' | 'empty' | 'long'

// Checked before anything is counted, so an empty answer costs nobody anything.
export function textDecision(text: string): TextDecision {
  if (text.trim() === '') return 'empty'
  return text.length > DOOR.maxLength ? 'long' : 'ok'
}

export type DoorFacts = { switchOn: boolean; visitorToday: number; today: number; lastMinute: number }

export type DoorDecision =
  | { act: 'read' }
  | { act: 'cottage' }
  | { act: 'trip' }
  | { act: 'refuse'; why: 'closed' | 'visitor' | 'full' }

export function doorDecision(f: DoorFacts): DoorDecision {
  if (!f.switchOn) return { act: 'refuse', why: 'closed' }
  // The visitor's own limit comes first, so one person sending again and again
  // can never close the town for everyone.
  if (f.visitorToday >= DOOR.perVisitorPerDay) return { act: 'refuse', why: 'visitor' }
  if (f.lastMinute >= DOOR.floodPerMinute) return { act: 'trip' }
  if (f.today >= DOOR.placesPerDay) return { act: 'refuse', why: 'full' }
  if (f.today >= DOOR.readsPerDay) return { act: 'cottage' }
  return { act: 'read' }
}

// One person's connection. An IPv6 home holds billions of addresses, so the
// first four groups (its /64) stand for all of them.
export function connectionOf(ip: string): string {
  if (!ip.includes(':')) return ip
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip)
  if (mapped) return mapped[1]
  const [head, tail = ''] = ip.toLowerCase().split('%')[0].split('::')
  const left = head ? head.split(':') : []
  const right = tail ? tail.split(':') : []
  const gap = ip.includes('::') ? Math.max(0, 8 - left.length - right.length) : 0
  const groups = [...left, ...Array<string>(gap).fill('0'), ...right]
  return groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':') + '::/64'
}
