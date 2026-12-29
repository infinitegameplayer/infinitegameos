import type { NextConfig } from 'next'
import { contentSecurityPolicy } from './src/lib/csp'

// Content negotiation: when an AI agent requests text/markdown or text/plain,
// rewrite to the /markdown handler which returns clean markdown instead of HTML.
// Pattern: Vercel Feb 2026, https://vercel.com/blog/making-agent-friendly-pages-with-content-negotiation
const markdownAcceptRegex =
  '(?=.*(?:text/plain|text/markdown))(?!.*text/html.*(?:text/plain|text/markdown)).*'

const nextConfig: NextConfig = {
  // The footer's year at build time (src/components/CopyrightYear.tsx).
  env: { BUILD_YEAR: String(new Date().getFullYear()) },
  // The 15-Hour Week's card pages render per request and read their drawings
  // from disk, so the host has to ship those files with the function.
  outputFileTracingIncludes: {
    '/15-hour-week/next-door/[id]': ['./src/components/town/art/*'],
  },
  images: {
    formats: ['image/webp'],
  },
  async redirects() {
    return [
      // The project's own vercel.app host served the whole site as a duplicate
      // (Brand Audit Sitting A, 2026-09-25). Exact host only, so preview
      // deployment URLs still answer. 308, path kept.
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'infinitegameos.vercel.app' }],
        destination: 'https://www.infinitegameos.io/:path*',
        permanent: true,
      },
      // Two pages answered "what is Infinite Game OS" two ways. Merged into
      // /the-os (Brand Audit Sitting B, 2026-09-25). Search Console showed no
      // query for "infinite game os" in three months, so the ruled direction held.
      { source: '/infinite-game-os', destination: '/the-os', permanent: true },
      {
        source: '/concepts/contribution-flywheel',
        destination: '/concepts/creator-flywheel',
        permanent: true,
      },
      {
        source: '/concepts/four-container-journey',
        destination: '/concepts',
        permanent: true,
      },
      // The Playbooks stub retired 2026-09-24 (ruling 9). The Playbooks are sold
      // on Side Quest HQ, so the word lands where they live.
      {
        source: '/playbooks',
        destination: 'https://www.sidequesthq.co/products',
        permanent: true,
      },
    ]
  },
  async rewrites() {
    // The catch-all content-negotiation rewrite must NOT match paths that look
    // like static files. The path-to-regexp negative lookahead below excludes
    // any path containing a dot (file extension) anywhere. Page slugs are
    // always extension-free (kebab-case alphanumeric), so this is safe.
    // Without this exclusion, marketplace.json, llms.txt, robots.txt,
    // sitemap.xml, AGENTS.md, igos-index.json, llms-full.txt and all SVG/PNG/
    // ICO assets 404 to any AI agent that prefers text/markdown.
    return {
      beforeFiles: [
        {
          source: '/:path((?!.*\\.).*)',
          destination: '/markdown/:path',
          has: [
            {
              type: 'header',
              key: 'accept',
              value: markdownAcceptRegex,
            },
          ],
        },
      ],
      afterFiles: [],
      fallback: [],
    }
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            // CSP is strict by default. Analytics hosts are sourced from env vars
            // (NEXT_PUBLIC_UMAMI_URL, NEXT_PUBLIC_POSTHOG_HOST) so changing the
            // env var updates the policy without a code edit.
            // unsafe-inline for script-src is required for Next.js hydration on
            // prerendered pages. src/proxy.ts swaps it for a nonce on the routes
            // that render per request. Directives live in src/lib/csp.ts.
            key: 'Content-Security-Policy',
            value: contentSecurityPolicy(),
          },
          // RFC 8288 Link headers: point AI agents to structured resources
          {
            key: 'Link',
            value:
              '<https://www.infinitegameos.io/llms.txt>; rel="ai-agent"; type="text/plain", <https://www.infinitegameos.io/sitemap.xml>; rel="sitemap"; type="application/xml"',
          },
          {
            key: 'Content-Signal',
            value: 'ai-train=yes, search=yes, ai-input=yes',
          },
          // Content-Usage mirrors Content-Signal in the converging IETF aipref vocabulary
          // (draft-ietf-aipref-attach / vocab-06). Early-align insurance, draft not yet ratified.
          // train-ai and search are the two standardized tokens. ai-input has no standard equivalent yet.
          {
            key: 'Content-Usage',
            // ai-use (draft-ietf-aipref-vocab-08) covers use in AI answers, the same
            // permission Content-Signal states as ai-input=yes. King-ruled 2026-09-28.
            value: 'train-ai=y, ai-use=y, search=y',
          },
          // Vary: Accept. Required because /markdown rewrite is content-negotiated.
          // Prevents CDN cache poisoning between text/html and text/markdown responses.
          { key: 'Vary', value: 'Accept' },
        ],
      },
      // Referrer-Policy is split out of the global block. The /preferences URL
      // carries the subscriber email and a live token, so that route family must
      // leak no referrer even on a same-origin click. Every other path keeps the
      // site default. The two sources are mutually exclusive, so exactly one
      // Referrer-Policy header lands per path (Next emits every matching source).
      {
        source: '/((?!preferences|updates/join).*)',
        headers: [{ key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' }],
      },
      {
        source: '/preferences',
        headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
      },
      {
        source: '/preferences/:path*',
        headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
      },
      // A visitor's card page is for the friend it was sent to: no search listing
      // and no training, in HTML or as its markdown copy.
      ...['/15-hour-week/next-door/:path*', '/markdown/15-hour-week/next-door/:path*'].map((source) => ({
        source,
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Content-Signal', value: 'ai-train=no, search=no, ai-input=no' },
          { key: 'Content-Usage', value: 'train-ai=n, ai-use=n, search=n' },
        ],
      })),
      // The one-tap join link from an email letter carries the reader's address.
      {
        source: '/updates/join',
        headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }],
      },
    ]
  },
}

export default nextConfig
