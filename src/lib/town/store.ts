// Where places are kept. Two stores behind one shape: Supabase for the deployed
// site, and memory for tests and for a machine with no database. Neither has
// anywhere to put a visitor's sentence.

import type { SupabaseClient } from '@supabase/supabase-js'
import type { PublicPlace } from './contract'
import { DOOR } from './door'

export type Counts = { switchOn: boolean; visitorToday: number; today: number; lastMinute: number }

export type NewPlace = PublicPlace & { parent: string | null; via: string | null; secretHash: string }

export interface TownStore {
  // Counts this attempt and returns the counts as they stood before it. Past the
  // visitor's own limit only the visitor's count moves.
  knock(visitor: string): Promise<Counts>
  // Closes the town. True only for the call that closed it.
  trip(): Promise<boolean>
  add(place: NewPlace): Promise<void>
  byId(id: string): Promise<PublicPlace | null>
  // Whether a place was ever here, standing or taken back.
  known(id: string): Promise<boolean>
  // The first place opened through this one's card.
  nextDoorTo(id: string): Promise<PublicPlace | null>
  remove(secretHash: string): Promise<boolean>
  view(limit: number): Promise<{ places: PublicPlace[]; total: number; open: boolean }>
}

export function memoryStore(now: () => number = Date.now): TownStore & { rows: (NewPlace & { removed: boolean })[] } {
  const rows: (NewPlace & { removed: boolean })[] = []
  const counts = new Map<string, number>()
  let on = true
  const live = () => rows.filter((r) => !r.removed)
  const pub = (r: NewPlace | undefined): PublicPlace | null => (r ? { id: r.id, kind: r.kind, label: r.label } : null)
  return {
    rows,
    async knock(visitor) {
      if (!on) return { switchOn: false, visitorToday: 0, today: 0, lastMinute: 0 }
      const day = Math.floor(now() / 86_400_000)
      const keys = [`${day}:v:${visitor}`, `${day}:all`, `m:${Math.floor(now() / 60_000)}`]
      const [v, all, m] = keys.map((k) => counts.get(k) ?? 0)
      counts.set(keys[0], v + 1)
      if (v < DOOR.perVisitorPerDay) {
        counts.set(keys[1], all + 1)
        counts.set(keys[2], m + 1)
      }
      return { switchOn: on, visitorToday: v, today: all, lastMinute: m }
    },
    async trip() {
      const was = on
      on = false
      return was
    },
    async add(place) {
      rows.push({ ...place, removed: false })
    },
    async byId(id) {
      return pub(live().find((r) => r.id === id))
    },
    async known(id) {
      return rows.some((r) => r.id === id)
    },
    async nextDoorTo(id) {
      return pub(live().find((r) => r.parent === id))
    },
    async remove(hash) {
      const row = live().find((r) => r.secretHash === hash)
      if (!row) return false
      row.removed = true
      return true
    },
    async view(limit) {
      const l = live()
      return { places: l.slice(-limit).reverse().map((r) => pub(r)!), total: l.length, open: on }
    },
  }
}

// Preview and production share one database, so every row and count carries its
// env and neither ever reads the other's.
export function supabaseStore(db: SupabaseClient, env: 'production' | 'preview'): TownStore {
  const fail = (what: string, error: { message: string } | null) => {
    if (error) throw new Error(`town: ${what} failed (${error.message.slice(0, 120)})`)
  }
  const live = (columns: string, options?: { count: 'exact' }) =>
    db.from('town_places').select(columns, options).eq('env', env).is('removed_at', null)

  return {
    async knock(visitor) {
      const { data, error } = await db.rpc('town_knock', { p_env: env, p_visitor: visitor, p_visitor_limit: DOOR.perVisitorPerDay })
      fail('knock', error)
      const row = (Array.isArray(data) ? data[0] : data) as
        | { switch_on: boolean; visitor_today: number; today: number; last_minute: number }
        | undefined
      if (!row) throw new Error('town: knock returned nothing')
      return { switchOn: row.switch_on, visitorToday: row.visitor_today, today: row.today, lastMinute: row.last_minute }
    },
    async trip() {
      const { data, error } = await db
        .from('town_switch')
        .update({ is_on: false, changed_at: new Date().toISOString() })
        .eq('env', env)
        .eq('is_on', true)
        .select('env')
      fail('trip', error)
      return (data ?? []).length === 1
    },
    async add(p) {
      const { error } = await db.from('town_places').insert({
        id: p.id, env, kind: p.kind, label: p.label, parent: p.parent, via: p.via, secret_hash: p.secretHash,
      })
      fail('add', error)
    },
    async byId(id) {
      const { data, error } = await live('id, kind, label').eq('id', id).maybeSingle()
      fail('byId', error)
      return data as PublicPlace | null
    },
    async known(id) {
      const { data, error } = await db.from('town_places').select('id').eq('env', env).eq('id', id).maybeSingle()
      fail('known', error)
      return data !== null
    },
    async nextDoorTo(id) {
      const { data, error } = await live('id, kind, label').eq('parent', id).order('created_at').limit(1).maybeSingle()
      fail('nextDoorTo', error)
      return data as PublicPlace | null
    },
    async remove(hash) {
      // The label and the secret go. The bare row stays, so the count of what
      // grew from it still holds.
      const { data, error } = await db
        .from('town_places')
        .update({ removed_at: new Date().toISOString(), kind: 'cottage', label: 'cottage', secret_hash: null })
        .eq('env', env)
        .eq('secret_hash', hash)
        .is('removed_at', null)
        .select('id')
      fail('remove', error)
      return (data ?? []).length === 1
    },
    async view(limit) {
      const [places, sw] = await Promise.all([
        live('id, kind, label', { count: 'exact' }).order('created_at', { ascending: false }).limit(limit),
        db.from('town_switch').select('is_on').eq('env', env).maybeSingle(),
      ])
      fail('view', places.error)
      fail('switch', sw.error)
      return { places: (places.data ?? []) as unknown as PublicPlace[], total: places.count ?? 0, open: sw.data?.is_on === true }
    },
  }
}
