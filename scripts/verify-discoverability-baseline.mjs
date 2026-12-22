#!/usr/bin/env node
/**
 * verify-discoverability-baseline.mjs
 *
 * Live discoverability baseline check for infinitegameos.io. Confirms the
 * machine-legible surface AI crawlers and agents depend on is actually being
 * served, from the live www origin.
 *
 * Third and final site to receive a live net, closing the coverage rotation the
 * Site Update skill opened on 2026-07-14 and named again on 2026-07-24. Until
 * this file existed, IGOS could drift for months and look fine, because looking
 * fine is exactly what a stale surface does.
 *
 * Written by asking the question the 2026-07-24 rotation entry names: when
 * extending a net to another site, the highest-yield move is asking what the
 * earlier nets never checked. Three answers, and all three are checked here:
 *
 *   1. REDIRECT HOPS IN THE SITEMAP. The sibling scripts resolve each sitemap
 *      URL with a plain fetch, which follows redirects, so a URL that 301s to
 *      somewhere else still reports 200 and still passes. A sitemap advertising
 *      a redirect spends crawler budget on a hop the crawler did not need. This
 *      script resolves with redirect: 'manual' and asserts the FIRST response is
 *      200, so a hop is visible rather than absorbed.
 *
 *   2. THE SITEMAP DIRECTIVE INSIDE robots.txt. Both siblings assert only that
 *      a Sitemap: line exists. The URL on that line is never fetched and never
 *      checked for www form, so robots.txt could point a crawler at an apex or
 *      dead sitemap and every check would still pass.
 *
 *   3. THE NAMED AI CRAWLER ALLOWANCES. IGOS courts AI crawlers deliberately
 *      and robots.txt names each one. A silent regression that dropped those
 *      groups would leave the site reachable and the intent gone.
 *
 * Carried forward from the lanebelone net: www-canonical is checked across BOTH
 * llms surfaces. Checking one of two equivalent surfaces reports the health of
 * the surface checked, never the pair.
 *
 * POSITIVE CONTROL. The redirect assertion is an assertion of absence, so it
 * carries a control that proves the detector can see a redirect that is present
 * before any absence is believed. The control fetches the apex origin, which is
 * known to redirect to www. A failed control voids the redirect result rather
 * than passing it, per the 2026-07-24 lesson that a broken instrument reports
 * clean.
 *
 * Reference: Web Strategy Codex V.9 (www-canonical), VI.7 (page-type schema).
 *
 * Runtime: post-deploy gate or manual. Pairs with Deploy Seal.
 *   Manual:   node scripts/verify-discoverability-baseline.mjs
 *   CI gate:  node scripts/verify-discoverability-baseline.mjs --json
 *
 * Flags:
 *   --base <url>   Origin to check. Default https://www.infinitegameos.io
 *   --json         Emit a structured JSON report on stdout.
 *   --skip-sitemap Skip the per-URL sitemap resolution sweep (faster).
 *   --help         Print usage.
 *
 * Exit code: 0 when every check passes, 1 on any failure.
 *
 * Ambassador Doctrine: external-facing fetcher. The User-Agent identifies the
 * routine and links back to the site association (Saṃśraya: confirm the outward
 * surface before declaring it sound).
 */

const DEFAULT_BASE = 'https://www.infinitegameos.io'
const APEX_ORIGIN = 'https://infinitegameos.io'
const APEX_RE = /https:\/\/infinitegameos\.io/g
const UA =
  'InfiniteGameOS-DiscoverabilityBaseline/1.0 (+https://www.infinitegameos.io; Kingdom discoverability self-audit)'

// Every request gives up after 30 seconds. On 2026-10-05 two scheduled runs sat
// until the 15-minute job timeout, GitHub cancelled them, and a cancelled job
// opened no alarm. A request that hangs now fails its own check by name.
const FETCH_TIMEOUT_MS = Number(process.env.NET_FETCH_TIMEOUT_MS) || 30_000
const fetch = (url, opts = {}) =>
  globalThis.fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), ...opts })

// robots.txt names these deliberately. IGOS invites AI crawlers rather than
// tolerating them, and the invitation is the thing worth guarding.
const EXPECTED_AI_AGENTS = ['GPTBot', 'ClaudeBot', 'anthropic-ai', 'Google-Extended', 'Applebot']

function parseArgs(argv) {
  const args = { base: DEFAULT_BASE, json: false, skipSitemap: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--base') args.base = argv[++i]
    else if (a === '--json') args.json = true
    else if (a === '--skip-sitemap') args.skipSitemap = true
    else if (a === '--help') args.help = true
  }
  return args
}

async function fetchResource(url, accept) {
  const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: accept } })
  const body = await res.text()
  return { status: res.status, finalUrl: res.url, body }
}

function extractJsonLdBlocks(html) {
  const blocks = []
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  let m
  while ((m = re.exec(html)) !== null) {
    try {
      blocks.push(JSON.parse(m[1].trim()))
    } catch {
      blocks.push({ __parseError: true })
    }
  }
  return blocks
}

function flattenNodes(block) {
  if (Array.isArray(block)) return block.flatMap(flattenNodes)
  if (block && typeof block === 'object') {
    if (Array.isArray(block['@graph'])) return block['@graph'].flatMap(flattenNodes)
    return [block]
  }
  return []
}

function typesPresent(html) {
  const types = new Set()
  for (const block of extractJsonLdBlocks(html)) {
    for (const node of flattenNodes(block)) {
      if (node && typeof node['@type'] === 'string') types.add(node['@type'])
    }
  }
  return types
}

async function checkStaticFile(base, path, sanity) {
  const url = `${base}${path}`
  const violations = []
  let res
  try {
    res = await fetchResource(url, '*/*')
  } catch (err) {
    return { name: path, violations: [`fetch error: ${err.message}`] }
  }
  if (res.status !== 200) {
    violations.push(`HTTP ${res.status} (expected 200, resolved ${res.finalUrl})`)
    return { name: path, violations }
  }
  violations.push(...sanity(res.body))
  return { name: path, violations }
}

function apexViolations(body, label) {
  const apex = body.match(APEX_RE)
  return apex ? [`${apex.length} apex-form internal link(s) in ${label} (codex V.9 is www-canonical)`] : []
}

function sanityRobots(body) {
  const v = []
  if (!/user-agent:/i.test(body)) v.push('no User-agent group')
  const missing = EXPECTED_AI_AGENTS.filter(
    (a) => !new RegExp(`user-agent:\\s*${a}\\b`, 'i').test(body)
  )
  if (missing.length > 0) v.push(`AI crawler group(s) missing: ${missing.join(', ')}`)
  return v
}

// The line both sibling scripts assert exists and never read. A robots.txt can
// point a crawler at an apex-form or dead sitemap while every other check passes.
async function checkRobotsSitemapDirective(base) {
  const violations = []
  let body
  try {
    const res = await fetchResource(`${base}/robots.txt`, '*/*')
    if (res.status !== 200) return { name: 'robots.txt Sitemap directive', violations: [`robots.txt HTTP ${res.status}`] }
    body = res.body
  } catch (err) {
    return { name: 'robots.txt Sitemap directive', violations: [`fetch error: ${err.message}`] }
  }

  const lines = [...body.matchAll(/^\s*sitemap:\s*(\S+)\s*$/gim)].map((m) => m[1])
  if (lines.length === 0) {
    return { name: 'robots.txt Sitemap directive', violations: ['no Sitemap directive'] }
  }

  for (const url of lines) {
    if (!url.startsWith(`${base}/`)) {
      violations.push(`Sitemap directive is ${url}, expected the ${base} origin`)
      continue
    }
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA } })
      if (res.status !== 200) violations.push(`Sitemap directive ${url} -> HTTP ${res.status}`)
    } catch (err) {
      violations.push(`Sitemap directive ${url} -> ${err.message}`)
    }
  }
  return { name: `robots.txt Sitemap directive (${lines.length})`, violations }
}

// The rules themselves, read rather than assumed. Every net on the three sites
// checked that robots.txt is served and where its Sitemap line points, and none
// read a rule, so `Disallow: /markdown/` (trailing slash) let Google crawl the
// homepage twin at /markdown on this site until gsc-status --inspect found it
// (2026-10-28). Web Strategy Codex Conflict 8: Googlebot and Bingbot carry
// `Disallow: /markdown`, no group carries the trailing-slash form, no other
// group blocks /markdown (the AI crawlers the twins exist for stay free), and no
// crawler is blocked from the whole site except the bulk-corpus ones named here.
const MARKDOWN_BLOCKED_FOR = ['googlebot', 'bingbot']
const WHOLE_SITE_BLOCKED_OK = ['ccbot', 'bytespider']

function robotsRuleViolations(body) {
  const groups = []
  let cur = null
  let lastWasAgent = false
  for (const raw of body.split(/\r?\n/)) {
    const m = raw.replace(/#.*/, '').trim().match(/^([a-z-]+)\s*:\s*(.*)$/i)
    if (!m) continue
    const key = m[1].toLowerCase()
    const val = m[2].trim()
    if (key === 'user-agent') {
      if (!lastWasAgent) groups.push((cur = { agents: [], disallow: [] }))
      cur.agents.push(val.toLowerCase())
      lastWasAgent = true
      continue
    }
    lastWasAgent = false
    if (key === 'disallow' && cur && val) cur.disallow.push(val)
  }
  const v = []
  for (const g of groups) {
    const who = g.agents.join(', ')
    if (g.disallow.includes('/') && !g.agents.every((a) => WHOLE_SITE_BLOCKED_OK.includes(a))) v.push(`${who}: Disallow: / blocks the whole site`)
    if (g.disallow.includes('/markdown/')) v.push(`${who}: Disallow: /markdown/ (trailing slash) leaves the /markdown homepage twin crawlable`)
    if (g.disallow.some((d) => d.startsWith('/markdown')) && !g.agents.every((a) => MARKDOWN_BLOCKED_FOR.includes(a))) v.push(`${who}: blocks /markdown, which the AI crawlers must reach`)
  }
  for (const bot of MARKDOWN_BLOCKED_FOR) {
    const g = groups.find((x) => x.agents.includes(bot))
    if (!g || !g.disallow.includes('/markdown')) v.push(`${bot}: no Disallow: /markdown`)
  }
  return v
}

// Proves the reader can fail before trusting a pass: a planted body carrying the
// trailing-slash form, a blanket block, no Bingbot group and a * group blocking
// /markdown must raise all four.
async function checkRobotsRules(base) {
  const planted = 'User-agent: *\nDisallow: /markdown\n\nUser-agent: Googlebot\nDisallow: /markdown/\n\nUser-agent: GPTBot\nDisallow: /\n'
  const seen = robotsRuleViolations(planted)
  const want = ['trailing slash', 'whole site', 'bingbot: no Disallow', 'AI crawlers must reach']
  const missed = want.filter((w) => !seen.some((s) => s.includes(w)))
  const control = { name: 'robots rule reader control', violations: missed.map((w) => `control did not raise "${w}"; result void`) }
  if (missed.length) return [control, { name: 'robots.txt rules (Conflict 8)', violations: ['skipped: reader control failed'] }]
  try {
    const res = await fetchResource(`${base}/robots.txt`, '*/*')
    if (res.status !== 200) return [control, { name: 'robots.txt rules (Conflict 8)', violations: [`robots.txt HTTP ${res.status}`] }]
    return [control, { name: 'robots.txt rules (Conflict 8)', violations: robotsRuleViolations(res.body) }]
  } catch (err) {
    return [control, { name: 'robots.txt rules (Conflict 8)', violations: [`fetch error: ${err.message}`] }]
  }
}

// The llms surfaces were checked for their form and their www-canonical links,
// and no net ever resolved a link inside them (Site Update rotation, 2026-12-02).
// An agent that follows a manifest link into a 404 or a redirect is a reader the
// site loses. Absolute same-site URLs and root-relative list entries ("- /path: ...")
// are resolved with redirect: 'manual'. /api/ paths are endpoints, not pages.
function llmsSiteLinks(body, base) {
  const host = new URL(base).host.replace(/^www\./, '')
  const out = new Set()
  for (const m of body.matchAll(/https?:\/\/[^\s)\]>"'`]+/g)) {
    let u
    try {
      u = new URL(m[0].replace(/[.,;:]+$/, ''))
    } catch {
      continue
    }
    if (u.host.replace(/^www\./, '') === host) out.add(u.pathname + u.search)
  }
  for (const m of body.matchAll(/^- (\/[^\s:]*):/gm)) out.add(m[1])
  return [...out].filter((p) => !p.startsWith('/api/'))
}

async function checkLlmsLinks(base) {
  // Positive control: the extractor must find exactly the three same-site links
  // planted here and skip the other host, the inline slash command and the API path.
  const planted = llmsSiteLinks(
    '- /a: x\nSee https://www.example.com/b and https://example.com/c.\nNot https://other.com/d, /ship inline or https://www.example.com/api/x',
    'https://www.example.com'
  )
    .sort()
    .join(' ')
  const results = [
    {
      name: 'llms link extractor control',
      violations: planted === '/a /b /c' ? [] : [`control expected "/a /b /c", read "${planted}"; result void`],
    },
  ]
  if (planted !== '/a /b /c') {
    results.push({ name: 'llms links', violations: ['skipped: extractor control failed'] })
    return results
  }
  const control = await redirectDetectorControl()
  if (!control.ok) {
    results.push({ name: 'llms links', violations: [`skipped: redirect detector control failed: ${control.observed}`] })
    return results
  }
  const paths = new Set()
  for (const file of ['/llms.txt', '/llms-full.txt']) {
    try {
      const res = await fetchResource(`${base}${file}`, '*/*')
      if (res.status !== 200) {
        results.push({ name: 'llms links', violations: [`${file} HTTP ${res.status}`] })
        return results
      }
      for (const p of llmsSiteLinks(res.body, base)) paths.add(p)
    } catch (err) {
      results.push({ name: 'llms links', violations: [`${file} fetch error: ${err.message}`] })
      return results
    }
  }
  const bad = []
  for (const p of paths) {
    try {
      const res = await fetch(`${base}${p}`, { method: 'HEAD', redirect: 'manual', headers: { 'User-Agent': UA } })
      if (res.status >= 300 && res.status < 400) {
        bad.push(`${p} -> HTTP ${res.status} redirect to ${res.headers.get('location') ?? 'unknown'}`)
      } else if (res.status !== 200) {
        bad.push(`${p} -> HTTP ${res.status}`)
      }
    } catch (err) {
      bad.push(`${p} -> ${err.message}`)
    }
  }
  results.push({ name: `llms links (${paths.size} resolved, hop-free)`, violations: bad })
  return results
}

function sanityLlms(body) {
  const v = []
  if (!/^#\s+Infinite Game OS/m.test(body)) v.push('missing "# Infinite Game OS" header')
  v.push(...apexViolations(body, 'llms.txt'))
  return v
}

function sanityLlmsFull(body) {
  const v = []
  if (!/^#\s+/m.test(body)) v.push('missing markdown header')
  v.push(...apexViolations(body, 'llms-full.txt'))
  return v
}

function sanitySitemap(body) {
  const v = []
  if (!/<urlset[\s>]/.test(body)) v.push('no <urlset> root')
  if (!/<loc>https:\/\/www\.infinitegameos\.io/.test(body)) v.push('no www <loc> entries')
  return v
}

function sanityRss(body) {
  const v = []
  if (!/<rss[\s>]/.test(body) && !/<feed[\s>]/.test(body)) v.push('no <rss> or <feed> root')
  if (!/<channel[\s>]/.test(body) && !/<entry[\s>]/.test(body)) v.push('no channel or entries')
  v.push(...apexViolations(body, 'rss.xml'))
  return v
}

async function checkHomepage(base) {
  const results = []
  let html
  try {
    const res = await fetchResource(`${base}/`, 'text/html')
    if (res.status !== 200) {
      return [{ name: 'homepage', violations: [`HTTP ${res.status} (resolved ${res.finalUrl})`] }]
    }
    html = res.body
  } catch (err) {
    return [{ name: 'homepage', violations: [`fetch error: ${err.message}`] }]
  }

  const jsonLd = []
  const types = typesPresent(html)
  for (const t of ['WebSite', 'Organization']) {
    if (!types.has(t)) jsonLd.push(`no ${t} JSON-LD node`)
  }
  if (types.has('__parseError')) jsonLd.push('a JSON-LD block failed to parse')
  results.push({ name: 'homepage JSON-LD', violations: jsonLd })

  const canon = []
  const m = html.match(/<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)
  if (!m) canon.push('no canonical link element')
  else if (!m[1].startsWith(base)) canon.push(`canonical is ${m[1]}, expected the ${base} origin`)
  results.push({ name: 'homepage canonical', violations: canon })

  return results
}

// Proves the redirect detector can see a redirect that is present, before any
// absence of redirects is believed. The apex origin is known to redirect to www.
// llms-full.txt promises "structured summaries of each page". Until 2026-09-28
// its update sections named 28 of the 57 posts in the sitemap, because both
// were written by hand. The section is now generated from content/updates at
// build (scripts/generate-llms-updates.mjs); this check holds it to the
// sitemap, the list a crawler actually walks.
async function checkLlmsFullCoversUpdates(base) {
  const name = 'llms-full.txt covers every sitemap update'
  try {
    const sm = await fetchResource(`${base}/sitemap.xml`, '*/*')
    const lf = await fetchResource(`${base}/llms-full.txt`, '*/*')
    if (sm.status !== 200 || lf.status !== 200) return { name, violations: [`HTTP sitemap ${sm.status}, llms-full ${lf.status}`] }
    const slugs = [...new Set([...sm.body.matchAll(/\/updates\/([a-z0-9-]+)/g)].map((m) => m[1]))]
    if (!slugs.length) return { name, violations: ['no /updates/ URLs found in the sitemap, so the check proved nothing'] }
    const missing = slugs.filter((slug) => !lf.body.includes(`/updates/${slug}`))
    return { name: `${name} (${slugs.length - missing.length} of ${slugs.length})`, violations: missing.map((slug) => `missing /updates/${slug}`) }
  } catch (err) {
    return { name, violations: [`fetch error: ${err.message}`] }
  }
}

async function redirectDetectorControl() {
  try {
    const res = await fetch(`${APEX_ORIGIN}/`, {
      method: 'HEAD',
      redirect: 'manual',
      headers: { 'User-Agent': UA },
    })
    if (res.status >= 300 && res.status < 400) return { ok: true, observed: res.status }
    return { ok: false, observed: `HTTP ${res.status} from ${APEX_ORIGIN} (expected a 3xx)` }
  } catch (err) {
    return { ok: false, observed: `control fetch error: ${err.message}` }
  }
}

async function checkSitemapUrls(base) {
  let body
  try {
    const res = await fetchResource(`${base}/sitemap.xml`, '*/*')
    if (res.status !== 200) return [{ name: 'sitemap URLs', violations: [`sitemap HTTP ${res.status}`] }]
    body = res.body
  } catch (err) {
    return [{ name: 'sitemap URLs', violations: [`fetch error: ${err.message}`] }]
  }

  const locs = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim())
  if (locs.length === 0) return [{ name: 'sitemap URLs', violations: ['no <loc> entries'] }]

  const control = await redirectDetectorControl()
  const results = [
    {
      name: 'redirect detector control',
      violations: control.ok ? [] : [`control failed, redirect result is void: ${control.observed}`],
    },
  ]
  if (!control.ok) {
    results.push({ name: 'sitemap URLs', violations: ['skipped: redirect detector control failed'] })
    return results
  }

  const bad = []
  // Sequential rather than parallel: this is a courtesy crawl of the Kingdom's
  // own origin, and a burst of 100+ concurrent requests is what a crawler that
  // gets blocked looks like.
  for (const url of locs) {
    try {
      const res = await fetch(url, { method: 'HEAD', redirect: 'manual', headers: { 'User-Agent': UA } })
      if (res.status >= 300 && res.status < 400) {
        bad.push(`${url} -> HTTP ${res.status} redirect to ${res.headers.get('location') ?? 'unknown'}`)
      } else if (res.status !== 200) {
        bad.push(`${url} -> HTTP ${res.status}`)
      }
    } catch (err) {
      bad.push(`${url} -> ${err.message}`)
    }
  }
  results.push({ name: `sitemap URLs (${locs.length} checked, hop-free)`, violations: bad })
  return results
}

// Every sitemap page names itself as canonical. Added 2026-11-19 (Site Update
// coverage rotation): the net read the homepage canonical and no other page, and
// no net asked whether a page the sitemap advertises tells a crawler that some
// other URL is the real one. A sitemap URL whose canonical points elsewhere asks
// Google to index a page it is told to drop. Exactly one canonical tag is
// required, since two conflicting tags make Google ignore both.
const CANONICAL_TAG_RE = /<link\b[^>]*\brel=["']canonical["'][^>]*>/gi

function canonicalViolations(url, html) {
  const hrefs = [...html.matchAll(CANONICAL_TAG_RE)].map(
    (m) => (m[0].match(/\bhref=["']([^"']+)["']/i) ?? [])[1]
  )
  if (hrefs.length === 0) return ['no canonical link element']
  const out = []
  if (hrefs.length > 1) out.push(`${hrefs.length} canonical tags: ${hrefs.join(' | ')}`)
  const strip = (u) => (u ?? '').replace(/\/$/, '')
  if (strip(hrefs[0]) !== strip(url)) out.push(`canonical is ${hrefs[0]}`)
  return out
}

// Every sitemap page advertises the site's one RSS feed. Added 2026-11-25 (Site
// Update coverage rotation): Next.js replaces a page's `alternates` wholesale, so
// a page that sets its own canonical drops the root layout's feed link. Every
// infinitegameos page and two lanebelone pages had, while /rss.xml served 200
// and every net passed. Exactly one RSS link, pointing at the site's /rss.xml.
const ALTERNATE_TAG_RE = /<link\b[^>]*\brel=["']alternate["'][^>]*>/gi

function feedLinkViolations(feedUrl, html) {
  const hrefs = [...html.matchAll(ALTERNATE_TAG_RE)]
    .filter((m) => /\btype=["']application\/rss\+xml["']/i.test(m[0]))
    .map((m) => (m[0].match(/\bhref=["']([^"']+)["']/i) ?? [])[1])
  if (hrefs.length === 0) return ['no RSS feed link']
  const out = []
  if (hrefs.length > 1) out.push(`${hrefs.length} RSS feed links: ${hrefs.join(' | ')}`)
  if (hrefs[0] !== feedUrl) out.push(`feed link is ${hrefs[0]}`)
  return out
}

async function checkSitemapCanonicals(base) {
  // Positive control: the detector must flag a page canonical to another URL and
  // a page with none, and pass a self-canonical page, or its clean result is void.
  const page = `${base}/control`
  const controlOk =
    canonicalViolations(page, `<link rel="canonical" href="${base}/elsewhere">`).length === 1 &&
    canonicalViolations(page, '<title>x</title>').length === 1 &&
    canonicalViolations(page, `<link rel="canonical" href="${page}"/>`).length === 0
  const controlResult = {
    name: 'canonical detector control',
    violations: controlOk ? [] : ['control did not flag a foreign or missing canonical; result void'],
  }
  if (!controlOk) return [controlResult, { name: 'sitemap canonicals', violations: ['skipped: detector control failed'] }]

  let locs
  try {
    const res = await fetchResource(`${base}/sitemap.xml`, '*/*')
    locs = [...res.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim())
  } catch (err) {
    return [controlResult, { name: 'sitemap canonicals', violations: [`sitemap fetch error: ${err.message}`] }]
  }
  if (locs.length === 0) return [controlResult, { name: 'sitemap canonicals', violations: ['no <loc> entries'] }]

  // Feed control: a page with no feed link, one pointing elsewhere and a non-RSS
  // alternate are each flagged; the right link passes.
  const feed = `${base}/rss.xml`
  const feedControlOk =
    feedLinkViolations(feed, '<title>x</title>').length === 1 &&
    feedLinkViolations(feed, `<link rel="alternate" type="application/rss+xml" href="${base}/other.xml">`).length === 1 &&
    feedLinkViolations(feed, `<link rel="alternate" type="text/markdown" href="${base}/markdown">`).length === 1 &&
    feedLinkViolations(feed, `<link rel="alternate" type="application/rss+xml" href="${feed}"/>`).length === 0
  const feedControl = {
    name: 'feed link detector control',
    violations: feedControlOk ? [] : ['control did not flag a missing, foreign or non-RSS feed link; result void'],
  }

  const bad = []
  const feedBad = []
  for (const url of locs) {
    try {
      const res = await fetchResource(url, 'text/html')
      const at = new URL(url).pathname
      for (const v of canonicalViolations(url, res.body)) bad.push(`${at}: ${v}`)
      for (const v of feedLinkViolations(new URL('/rss.xml', url).href, res.body)) feedBad.push(`${at}: ${v}`)
    } catch (err) {
      bad.push(`${url} -> ${err.message}`)
    }
  }
  return [
    controlResult,
    { name: `sitemap canonicals (${locs.length} pages, self-referencing)`, violations: bad },
    feedControl,
    {
      name: `sitemap feed links (${locs.length} pages, one RSS link each)`,
      violations: feedControlOk ? feedBad : ['skipped: detector control failed'],
    },
  ]
}

// The redirect control accepts any 3xx because it only proves the detector can
// see a redirect. Codex V.9 is stricter: the apex answers 308 to the www host,
// and a 307 is a fail. Nothing checked that on the wire until 2026-10-08.
async function checkApexRedirect() {
  const name = 'apex redirect 308 to www'
  const www = APEX_ORIGIN.replace('https://', 'https://www.')
  try {
    const res = await fetch(`${APEX_ORIGIN}/`, { method: 'HEAD', redirect: 'manual', headers: { 'User-Agent': UA } })
    const loc = res.headers.get('location') || ''
    const violations = []
    if (res.status !== 308) violations.push(`HTTP ${res.status} from ${APEX_ORIGIN} (expected 308)`)
    if (loc !== www && !loc.startsWith(`${www}/`)) violations.push(`Location ${loc || '(none)'} (expected ${www}/)`)
    return { name, violations }
  } catch (err) {
    return { name, violations: [`fetch error: ${err.message}`] }
  }
}

// The header's eye, as a net (Site Update 2026-12-21, coverage rotation). Every
// check above reads what a crawler gets; none read the security headers the live
// origin sends, so a next.config.ts edit that dropped HSTS or the CSP would have
// passed every run. A GET, never a HEAD, since a host may answer HEAD otherwise.
// X-Frame-Options and frame-ancestors differ by site, so they are held to a safe
// set rather than one value.
const SECURITY_HEADER_RULES = [
  ['strict-transport-security', (v) => Number((v.match(/max-age=(\d+)/) || [])[1] || 0) >= 31536000 && /includesubdomains/i.test(v), 'max-age of a year or more with includeSubDomains'],
  ['x-content-type-options', (v) => v.trim().toLowerCase() === 'nosniff', 'nosniff'],
  ['referrer-policy', (v) => !/unsafe-url|no-referrer-when-downgrade/i.test(v), 'set, never unsafe-url'],
  ['x-frame-options', (v) => /^(deny|sameorigin)$/i.test(v.trim()), 'DENY or SAMEORIGIN'],
  ['permissions-policy', (v) => ['camera=()', 'microphone=()', 'geolocation=()'].every((t) => v.includes(t)), 'camera, microphone and geolocation off'],
]

function securityHeaderViolations(get) {
  const v = []
  for (const [header, ok, want] of SECURITY_HEADER_RULES) {
    const value = get(header)
    if (!value) v.push(`${header} missing (expected ${want})`)
    else if (!ok(value)) v.push(`${header}: ${value} (expected ${want})`)
  }
  const csp = get('content-security-policy')
  if (!csp) return [...v, 'content-security-policy missing']
  const d = new Map(
    csp
      .split(';')
      .map((p) => p.trim().split(/\s+/))
      .filter((p) => p[0])
      .map(([k, ...s]) => [k.toLowerCase(), s])
  )
  const expect = (directive, source) => {
    if (!(d.get(directive) || []).includes(source)) v.push(`CSP ${directive} lacks ${source}`)
  }
  expect('default-src', "'self'")
  expect('object-src', "'none'")
  expect('base-uri', "'self'")
  expect('form-action', "'self'")
  if (!d.has('frame-ancestors')) v.push('CSP frame-ancestors missing')
  else if (d.get('frame-ancestors').includes('*')) v.push('CSP frame-ancestors allows *')
  for (const directive of ['script-src', 'connect-src', 'frame-src']) {
    const sources = d.get(directive) || []
    for (const wide of ['*', 'https:', 'http:', "'unsafe-eval'"]) {
      if (sources.includes(wide)) v.push(`CSP ${directive} allows ${wide}`)
    }
  }
  return v
}

async function checkSecurityHeaders(base) {
  // Control first: a planted good set must pass, and a planted set with no HSTS,
  // no object-src and an open script-src must fail on each, so a clean live read
  // means the headers held, never that the checker went blind.
  const good = {
    'strict-transport-security': 'max-age=63072000; includeSubDomains; preload',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'x-frame-options': 'DENY',
    'permissions-policy': 'camera=(), microphone=(), geolocation=()',
    'content-security-policy':
      "default-src 'self'; script-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  }
  const bad = {
    ...good,
    'strict-transport-security': undefined,
    'content-security-policy':
      "default-src 'self'; script-src 'self' https:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  }
  const control = { name: 'security header detector control', violations: [] }
  const goodV = securityHeaderViolations((h) => good[h])
  const badV = securityHeaderViolations((h) => bad[h])
  if (goodV.length) control.violations.push(`a planted good set failed: ${goodV.join('; ')}`)
  for (const needle of ['strict-transport-security missing', "object-src lacks 'none'", 'script-src allows https:']) {
    if (!badV.some((x) => x.includes(needle))) control.violations.push(`a planted fault went unseen: ${needle}`)
  }
  const name = 'security headers on / (GET)'
  try {
    const res = await fetch(`${base}/`, { redirect: 'manual', headers: { 'User-Agent': UA } })
    const violations =
      res.status === 200
        ? securityHeaderViolations((h) => res.headers.get(h))
        : [`HTTP ${res.status} from ${base}/ (expected 200)`]
    await res.body?.cancel()
    return [control, { name, violations }]
  } catch (err) {
    return [control, { name, violations: [`fetch error: ${err.message}`] }]
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  if (args.help) {
    console.log(
      'Usage: node scripts/verify-discoverability-baseline.mjs [--base <url>] [--json] [--skip-sitemap]'
    )
    process.exit(0)
  }

  const base = args.base.replace(/\/$/, '')

  const results = []
  results.push(await checkStaticFile(base, '/robots.txt', sanityRobots))
  results.push(await checkRobotsSitemapDirective(base))
  results.push(...(await checkRobotsRules(base)))
  results.push(await checkApexRedirect())
  results.push(...(await checkSecurityHeaders(base)))
  results.push(await checkStaticFile(base, '/llms.txt', sanityLlms))
  results.push(await checkStaticFile(base, '/llms-full.txt', sanityLlmsFull))
  results.push(await checkLlmsFullCoversUpdates(base))
  results.push(await checkStaticFile(base, '/sitemap.xml', sanitySitemap))
  results.push(await checkStaticFile(base, '/rss.xml', sanityRss))
  results.push(...(await checkHomepage(base)))
  if (!args.skipSitemap) results.push(...(await checkLlmsLinks(base)))
  if (!args.skipSitemap) results.push(...(await checkSitemapUrls(base)))
  if (!args.skipSitemap) results.push(...(await checkSitemapCanonicals(base)))

  const failed = results.filter((r) => r.violations.length > 0)

  if (args.json) {
    console.log(
      JSON.stringify(
        { ok: failed.length === 0, checked: results.length, failed: failed.length, base, results },
        null,
        2
      )
    )
  } else {
    console.log(`Discoverability baseline against ${base}. ${results.length} checks\n`)
    for (const r of results) {
      if (r.violations.length === 0) {
        console.log(`  PASS  ${r.name}`)
      } else {
        console.log(`  FAIL  ${r.name}`)
        for (const v of r.violations) console.log(`          ${v}`)
      }
    }
    console.log(
      `\n${failed.length === 0 ? 'Discoverability baseline holds.' : `${failed.length} check(s) need attention.`}`
    )
  }

  process.exit(failed.length === 0 ? 0 : 1)
}

main().catch((err) => {
  console.error(`verify-discoverability-baseline: ${err.message}`)
  process.exit(1)
})
