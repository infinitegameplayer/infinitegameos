// The one line of the agent log that differs between the three sites (with
// discovery.ts and matcher.test.ts). Every other file in this folder is held
// byte-identical across infinitegameos, lanebelone and sidequesthq by
// shared-files.test.ts and its manifest.

import type { Site } from './row'

export const SITE: Site = 'infinitegameos'
