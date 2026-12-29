'use client'

// The year beside the copyright mark, so nobody has to change it each January.
// The page is served with the year it was built in (BUILD_YEAR, next.config.ts)
// and the browser corrects it, so a page built in December reads right in
// January. Both renders start from the same value, which keeps hydration clean.

import { useSyncExternalStore } from 'react'

const never = () => () => {}

export default function CopyrightYear() {
  const year = useSyncExternalStore(
    never,
    () => String(new Date().getFullYear()),
    () => process.env.BUILD_YEAR ?? '',
  )
  return <>{year}</>
}
