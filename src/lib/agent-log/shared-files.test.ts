import { describe, expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import manifest from './shared-files.json'

// The agent log runs the same code on infinitegameos, lanebelone and
// sidequesthq (Agent Visit Log plan, step 8). Every file in this folder but the
// per-site three is held to the manifest's SHA-256 (line endings read as LF),
// so an edit to one site's copy fails that site's build until the change is
// carried to all three. The vault's agent-log-copies.mjs carries it (--sync)
// and checks that the three manifests and copies agree (--check).

const DIR = join(process.cwd(), 'src', 'lib', 'agent-log')
const PER_SITE = ['site.ts', 'discovery.ts', 'matcher.test.ts']
const sha = (f: string) => createHash('sha256').update(readFileSync(join(DIR, f), 'utf8').replace(/\r\n/g, '\n')).digest('hex')

describe('the shared agent-log files', () => {
  it('each match the manifest held identical on the three sites', () => {
    const files = Object.entries(manifest.files as Record<string, string>)
    expect(files.length).toBeGreaterThan(5)
    for (const [f, h] of files) expect(sha(f), f).toBe(h)
  })

  it('leave no file in the folder unclassified', () => {
    const known = new Set([...Object.keys(manifest.files), ...PER_SITE, 'shared-files.json'])
    for (const f of readdirSync(DIR)) expect(known.has(f), f).toBe(true)
  })
})
