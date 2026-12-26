// The visitor's own answer to analytics: the switch on the privacy page, and the
// browser's Global Privacy Control setting. Either one turns Umami and PostHog
// off, clears what they and first-touch capture kept in this browser, and stops
// anything new being kept. Mirror of the lanebelone and IGOS copies. Keep
// byte-identical (King-approved 2026-12-26, Speak It Sell It harvest E3).

const CHOICE_KEY = 'analytics_choice'

// What the sites keep about a visit, beside PostHog's own keys (ph_, __ph_).
const VISIT_KEYS = ['first_touch', 'pdf_download', 'kingdom_attribution']
const POSTHOG_KEY = /^(?:__)?ph_/

type StorageName = 'localStorage' | 'sessionStorage'

export function browserSaysNo(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false
  return (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true
}

export function isAnalyticsOff(): boolean {
  if (typeof window === 'undefined') return false
  if (browserSaysNo()) return true
  try {
    return localStorage.getItem(CHOICE_KEY) === 'off'
  } catch {
    // blocked storage holds no answer, so the default stands
    return false
  }
}

function clearStorage(name: StorageName) {
  try {
    const store = globalThis[name]
    const keys: string[] = []
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i)
      if (key && (VISIT_KEYS.includes(key) || POSTHOG_KEY.test(key))) keys.push(key)
    }
    keys.forEach((key) => store.removeItem(key))
  } catch {
    // blocked storage kept nothing to clear
  }
}

// PostHog sets its cookie on the registrable domain, so both forms are expired.
function clearCookies() {
  try {
    const domain = window.location.hostname.replace(/^www\./, '')
    for (const pair of document.cookie.split(';')) {
      const name = pair.split('=')[0].trim()
      if (!POSTHOG_KEY.test(name)) continue
      document.cookie = `${name}=; Max-Age=0; path=/`
      document.cookie = `${name}=; Max-Age=0; path=/; domain=.${domain}`
    }
  } catch {
    // no cookie access: nothing to expire
  }
}

export function forgetVisit() {
  clearStorage('localStorage')
  clearStorage('sessionStorage')
  clearCookies()
}

// Returns false when the browser would not keep the answer, so the page can say
// so instead of showing a switch that did nothing.
export function chooseAnalytics(on: boolean): boolean {
  try {
    if (on) localStorage.removeItem(CHOICE_KEY)
    else localStorage.setItem(CHOICE_KEY, 'off')
  } catch {
    return false
  }
  if (!on) forgetVisit()
  return true
}
