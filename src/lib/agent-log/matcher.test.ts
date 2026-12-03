import { describe, expect, it } from 'vitest'
import { existsSync, readdirSync } from 'node:fs'
import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server'
import { buildRow, type RequestFacts } from './row'
import { DISCOVERY_FILES } from './discovery'
import { SITE } from './site'
import { NONCE_ROUTES } from '@/lib/csp'
import { config } from '@/proxy'

// The per-site half of the agent log's tests (with site.ts and discovery.ts):
// what this site's proxy matcher reaches and which of its pages keep no marker.
// The shared half is agent-log.test.ts, held identical by shared-files.test.ts.

describe('this site', () => {
  it('names itself', () => {
    expect(SITE).toBe('infinitegameos')
  })

  it('keeps no daily marker on any nonce route, each opened from an email link', () => {
    const f: RequestFacts = {
      method: 'GET', pathname: '/', ip: '203.0.113.77', accept: 'text/html', secFetchDest: 'document', secFetchMode: 'navigate',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      referer: null, country: 'US', signatureAgent: null, signatureInput: null,
    }
    const opts = { site: SITE, env: 'production' as const, now: new Date('2026-11-27T22:13:45Z'), visitorDay: 'a1b2c3d4e5f60718' }
    expect(NONCE_ROUTES.size).toBeGreaterThan(0)
    for (const p of NONCE_ROUTES) expect(buildRow({ ...f, pathname: p }, opts).visitor_day, p).toBeNull()
    expect(buildRow(f, opts).visitor_day).toBe('a1b2c3d4e5f60718')
  })
})

describe('the proxy matcher', () => {
  const nextConfig = {}
  const reaches = (url: string, headers: Record<string, string> = {}) =>
    unstable_doesMiddlewareMatch({ config, url, headers, nextConfig })

  it('reaches every agent discovery file, and each one exists', () => {
    for (const f of DISCOVERY_FILES) {
      expect(reaches(f.path), f.path).toBe(true)
      expect(existsSync(f.source), f.source).toBe(true)
    }
  })

  it('lists every text file at the public root as a discovery file', () => {
    const listed = new Set(DISCOVERY_FILES.map((f) => f.path))
    for (const name of readdirSync('public', { withFileTypes: true }).filter((d) => d.isFile()).map((d) => d.name)) {
      if (!/\.(txt|md|json|xml)$/.test(name)) continue
      if (/^[0-9a-f]{32}\.txt$/.test(name)) continue // the IndexNow key; still reached, never a discovery file
      expect(listed.has(`/${name}`), name).toBe(true)
    }
  })

  it('reaches every non-asset file anywhere under public/, and no asset file', () => {
    const ASSET = /\.(png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|eot|css|js|mjs|map)$/i
    const files = (readdirSync('public', { recursive: true, withFileTypes: true }) as import('node:fs').Dirent[])
      .filter((d) => d.isFile())
      .map((d) => `${d.parentPath ?? (d as unknown as { path: string }).path}/${d.name}`.replace(/\\/g, '/').replace(/^public/, ''))
    expect(files.length).toBeGreaterThan(10)
    for (const f of files) expect(reaches(f), f).toBe(!ASSET.test(f))
  })

  it('reaches every app route that serves a non-HTML file', () => {
    for (const p of ['/sitemap.xml', '/rss.xml', '/install/cursor/igos.mdc']) expect(reaches(p), p).toBe(true)
  })

  it('reaches pages, and HEAD and markdown requests to them', () => {
    for (const p of ['/', '/the-os', '/concepts/creator-flywheel', '/preferences', '/opengraph-image']) expect(reaches(p), p).toBe(true)
    expect(reaches('/the-os', { accept: 'text/markdown' })).toBe(true)
  })

  it('never reaches the API, build assets, the markdown handler, static files or a prefetch', () => {
    for (const p of ['/api/igos-subscribe', '/_next/static/chunks/a.js', '/_next/image', '/markdown/the-os', '/next.svg', '/sky/sky-vivid-1920.avif', '/images/x.png', '/favicon.ico', '/fonts/a.woff2', '/x.css', '/x.js.map']) {
      expect(reaches(p), p).toBe(false)
    }
    expect(reaches('/the-os', { 'next-router-prefetch': '1' })).toBe(false)
    expect(reaches('/the-os', { purpose: 'prefetch' })).toBe(false)
    expect(reaches('/the-os', { 'sec-purpose': 'prefetch' })).toBe(false)
    expect(reaches('/the-os', { 'sec-purpose': 'prefetch;prerender' })).toBe(false)
    expect(reaches('/markdown')).toBe(false)
    expect(reaches('/markdowns-are-fine')).toBe(true)
  })
})
