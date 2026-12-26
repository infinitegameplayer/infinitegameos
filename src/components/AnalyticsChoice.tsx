'use client'

import { useState, useSyncExternalStore } from 'react'
import { browserSaysNo, chooseAnalytics, isAnalyticsOff } from '@/lib/visitor-choice'

// The off switch on the privacy page. The page reloads after a choice, so the
// analytics gates read it the same way they do on any visit. Mirror of the
// lanebelone and IGOS copies. Keep byte-identical.
const subscribeToNothing = () => () => {}
const readState = () => (browserSaysNo() ? 'browser' : isAnalyticsOff() ? 'off' : 'on')
const serverState = () => 'unknown'

export function AnalyticsChoice() {
  const state = useSyncExternalStore(subscribeToNothing, readState, serverState)
  const [blocked, setBlocked] = useState(false)

  function choose(on: boolean) {
    if (chooseAnalytics(on)) window.location.reload()
    else setBlocked(true)
  }

  if (state === 'unknown') return null
  if (state === 'browser') {
    return <p role="status">Your browser sends Global Privacy Control, so analytics is off here.</p>
  }
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.75rem 1rem' }}>
      <span role="status">
        {blocked
          ? "Your browser isn't letting this site save your choice, so nothing changed."
          : state === 'off'
            ? 'Analytics is off in this browser.'
            : 'Analytics is on in this browser.'}
      </span>
      <button
        type="button"
        onClick={() => choose(state === 'off')}
        style={{ font: 'inherit', color: 'inherit', background: 'transparent', border: '1px solid currentColor', borderRadius: '0.5rem', padding: '0.6rem 1.1rem', minHeight: '44px', cursor: 'pointer' }}
      >
        {state === 'off' ? 'Turn analytics on' : 'Turn analytics off'}
      </button>
    </div>
  )
}
