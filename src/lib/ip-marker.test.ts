import { describe, it, expect, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const rpc = vi.fn()
vi.mock('@/lib/supabase', () => ({ getSupabaseAdmin: () => ({ rpc }) }))

import { ipMarker } from './ip-marker'

const IP = '203.0.113.7'

describe('ipMarker', () => {
  it('gives the same connection the same marker within a day, and never the address', async () => {
    rpc.mockResolvedValue({ data: [{ salt: 'a'.repeat(64) }], error: null })
    const one = await ipMarker(IP)
    expect(one).toMatch(/^[0-9a-f]{16}$/)
    expect(await ipMarker(IP)).toBe(one)
    expect(await ipMarker('203.0.113.8')).not.toBe(one)
    rpc.mockResolvedValue({ data: [{ salt: 'b'.repeat(64) }], error: null })
    expect(await ipMarker(IP)).not.toBe(one)
  })

  it('stores nothing when the salt is missing', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'down' } })
    expect(await ipMarker(IP)).toBeNull()
    rpc.mockRejectedValue(new Error('down'))
    expect(await ipMarker(IP)).toBeNull()
    expect(await ipMarker(null)).toBeNull()
  })

  // The privacy page's promise, held where the writes are.
  it('is the only thing the preference code writes in an address column', () => {
    const src = readFileSync(join(process.cwd(), 'src/lib/email-lists.ts'), 'utf8')
    const writes = src.match(/^\s*(?:requester_ip|ip): .*$/gm) ?? []
    expect(writes.length).toBeGreaterThanOrEqual(2)
    for (const w of writes) expect(w).toMatch(/marker/i)
  })
})
