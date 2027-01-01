// Where a signup came from, kept with the signup (King-approved 2026-12-26).
// The form sends it, the route cleans it and stores it in the submission row's
// own fields, so no table changes. The names match sidequesthq's forms
// (fields.attribution there), so one query reads all three sites.
//
// It holds the link's campaign tags and the host that linked here, nothing that
// identifies a person. A browser that said no to analytics sends none.
//
// This file is the same on lanebelone and infinitegameos.

import { readFirstTouch } from '@/lib/client-attribution'
import { isAnalyticsOff } from '@/lib/visitor-choice'

const TAGS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const
const KEPT = [...TAGS, 'referrer', 'first_referrer'] as const
const MAX = 200

function hostOf(url: string | undefined): string | undefined {
  try {
    return url ? new URL(url).hostname.toLowerCase() || undefined : undefined
  } catch {
    return undefined
  }
}

// In the browser. This visit's own tags come first, as a set; a visit that
// carries none is described by the first one.
export function signupSource(): Record<string, string> | undefined {
  try {
    if (isAnalyticsOff()) return undefined
    const here = new URLSearchParams(window.location.search)
    const first = readFirstTouch()
    const tagged = TAGS.some((k) => here.get(k))
    const out: Record<string, string> = {}
    for (const k of TAGS) {
      const v = tagged ? here.get(k) : first[k]
      if (v) out[k] = v.slice(0, MAX)
    }
    const came = hostOf(document.referrer)
    if (came && came !== window.location.hostname) out.referrer = came
    const firstCame = hostOf(first.referrer)
    if (firstCame) out.first_referrer = firstCame
    return Object.keys(out).length ? out : undefined
  } catch {
    return undefined // never the reason a signup fails
  }
}

// On the server. Only the names above, as short strings: a crafted post writes
// no other key and no bulk.
export function cleanSource(raw: unknown): Record<string, string> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined
  const out: Record<string, string> = {}
  for (const k of KEPT) {
    const v = Object.hasOwn(raw, k) ? (raw as Record<string, unknown>)[k] : undefined
    if (typeof v === 'string' && v.trim()) out[k] = v.trim().slice(0, MAX)
  }
  return Object.keys(out).length ? out : undefined
}
