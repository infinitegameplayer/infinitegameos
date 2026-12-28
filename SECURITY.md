# Security: Infinite Game OS

Last checked: 2026-12-21 (the CSP statements against `src/lib/csp.ts`)

## Active Security Measures

- HTTP security headers configured in `next.config.ts`:
  - `X-Frame-Options: DENY`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
  - `Content-Security-Policy`: built in `src/lib/csp.ts`; third-party scripts limited to the PostHog and Umami analytics hosts

## CSP Configuration

The policy is built in `src/lib/csp.ts`. `next.config.ts` sends this static form on every path:

```
default-src 'self';
script-src 'self' 'unsafe-inline' https://us.i.posthog.com https://us-assets.i.posthog.com [NEXT_PUBLIC_UMAMI_URL];
style-src 'self' 'unsafe-inline';
img-src 'self' data: https:;
font-src 'self' data:;
connect-src 'self' https://us.i.posthog.com https://us-assets.i.posthog.com [NEXT_PUBLIC_UMAMI_URL];
worker-src 'self' blob:;
frame-ancestors 'none';
base-uri 'self';
form-action 'self';
object-src 'none'
```

### Nonce routes (option A, 2026-10-25)

`src/proxy.ts` replaces the policy on four exact paths, all `force-dynamic` already: `/preferences`, `/preferences/cancel-email-change`, `/preferences/confirm-email-change` and `/unsubscribe`. On those, `script-src` swaps `'unsafe-inline'` for `'nonce-<value>'`, a fresh 16-byte value per request. Every other directive stays the same. No `'strict-dynamic'`, so the host list still governs external scripts. Next.js reads the nonce from the request header and stamps it on every executable inline script and every chunk during the render.

The nonce rule is `isNonceRoute()` in `src/lib/csp.ts`: exact paths only, never a `/preferences/:path*` prefix. An unknown `/preferences/<slug>` is answered with the prerendered 404 page, which carries no nonce, so it keeps the static policy. `contentSecurityPolicy()` throws on a malformed nonce. A route joins `NONCE_ROUTES` only once its page renders per request.

Since 2026-11-27 the proxy matcher reaches every page and agent discovery file, not only the nonce routes, because the proxy also runs the agent log (`src/lib/agent-log/`, which stores no IP address). So the matcher is no longer the nonce list: the proxy acts on the policy only where `isNonceRoute()` is true, and the logging runs in its own try block, so it can never change a response. `src/lib/csp.test.ts` holds the static policy, `isNonceRoute()`, the matcher's reach of every nonce route and the proxy's nonce-only-where-listed behavior, including when the logger throws.

### Inline script inventory (2026-10-25, Next.js 16.4.2, Turbopack build)

Every HTML page carries three executable inline scripts, all emitted by Next.js:

1. `<script id="_R_">`: the Turbopack chunk bootstrap. Identical on every page within one build.
2. `(self.__next_f=self.__next_f||[]).push([0])`: the RSC stream initializer. Identical on every page.
3. `self.__next_f.push([1,"..."])`: the RSC flight payload. Unique per page (140 prerendered pages gave 140 distinct hashes) and rebuilt with every deploy.

Data blocks and external scripts:

- `type="application/ld+json"` blocks (layout WebSite, Person and Organization, plus page schemas). These are data blocks. The browser never executes them, so `script-src` does not govern them.
- PostHog, Vercel BotID and Next.js chunks load as external scripts from `'self'` or the PostHog hosts. Umami loads through `next/script` with a `src`. None of them is inline.
- No Stripe, theme or font-loading inline scripts exist on this site.

### Why `'unsafe-inline'` remains in `script-src`

The flight payload is the blocker. Two routes away from `'unsafe-inline'` exist, and each costs something:

- **Nonces.** Next.js only attaches a nonce during a request render. All static and SSG pages would turn dynamic, losing CDN caching. The Next.js CSP guide states this directly.
- **Hashes.** Next.js has no supported inline-script hashing (`experimental.sri` covers external chunks only). Per-route headers in `next.config.ts` are fixed before prerendering, so the per-page payload hashes are unknown when the headers are built. A hash policy would need a post-build step patching `.next/routes-manifest.json` or a proxy reading a post-build hash file, both outside supported Next.js behavior and unverifiable outside Vercel. On-demand 404 renders (for example `/concepts/<unknown-slug>`) produce payloads no build-time hash covers.

Ledger item 2026-10-21 (Low) stays open for the static and SSG pages pending a ruling between those costs. The already dynamic routes carry the nonce policy (see "Nonce routes" above), except `/updates/join`, `/updates/leave` and `/15-hour-week/next-door/[id]`, which render per request and keep the static pages' policy (read 2026-12-28). `NONCE_ROUTES` matches exact paths only, so the last one needs a pattern to join it.

**If HubSpot, analytics, or any third-party script is added:** Update CSP before deploying.
The `connect-src`, `script-src`, and possibly `frame-src` directives must be expanded.

## Deferred Items

| Item | Status | Notes |
|---|---|---|
| CSP nonce or hash hardening | Partly done | Nonce policy live on the four dynamic preference and unsubscribe routes (2026-10-25). Static and SSG pages await a ruling: nonces turn them dynamic, hashes need an unsupported post-build step |
| Subresource Integrity (SRI) | Deferred | For any CDN-loaded assets added in future |

## Third-Party Scripts

The site launched with zero third-party scripts. It now loads two, both analytics: PostHog
(`us.i.posthog.com` and its assets host) and Umami (the host in `NEXT_PUBLIC_UMAMI_URL`).
No embeds and no HubSpot. Any further script or embed updates the CSP before deployment.

## Dependency Sprint Cadence

Next scheduled: 2026-07-01. Aligned with lanebelone.com and sidequesthq.co.

Run `npm audit` and review `npm outdated` at each sprint. Prioritize security patches.
