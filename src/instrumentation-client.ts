// PostHog initialization. Mirror of the lanebelone and IGOS copies. Keep byte-identical.
//
// Next runs this file after the HTML loads and before React hydrates. PostHog
// used to initialize inside PostHogProvider's useEffect, and React runs child
// effects before parent effects, so every component that captured on mount
// called posthog.capture on a client that did not exist yet. posthog-js dropped
// those events with no error and no request. PostHogPageView survived only
// because it sits behind a Suspense boundary and mounts later.
//
// The result held for four months without anything reporting a problem:
// product_page_view landed on 25 of 344 product views, every one of them
// mid-session and none on a session's first page, and cross_site_arrival and
// checkout_complete almost never recorded at all. Same class as the Umami mount
// race fixed in src/lib/umami.ts. Verified by
// Council Chamber/scripts/verify-posthog-mount-events.mjs, which was watched
// fail against production before this landed.

import posthog from 'posthog-js'
import { initBotId } from 'botid/client/core'
import { isNoTrackPath, isNonPublicHost, carriesPrivateParams, scrubAnalyticsEvent } from '@/lib/no-track'
import { BOTID_PROTECTED } from '@/lib/botid-routes'
import { forgetVisit, isAnalyticsOff } from '@/lib/visitor-choice'

// Vercel BotID attaches its browser signal to this site's form, checkout and
// preference routes (each site's list lives in src/lib/botid-routes.ts, so
// this file stays byte-identical). It runs on every page, the preference
// center included, because those routes are posted from there, and it is
// not analytics (Site Defensibility Read 2026-10-25).
initBotId({ protect: BOTID_PROTECTED })

// A visitor who turned analytics off, or whose browser sends Global Privacy
// Control, gets no PostHog and keeps nothing from an earlier visit.
const analyticsOff = isAnalyticsOff()
if (analyticsOff) forgetVisit()

// Privacy surfaces (the preference center) never initialize analytics. The
// entry URL carries a live signed token, so PostHog must not start here.
// Development servers and Vercel deployment URLs were writing pageviews into
// the production project, so a local session counted as a visitor.
if (!analyticsOff && !isNoTrackPath(window.location.pathname) && !isNonPublicHost(window.location.hostname)) {
  posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY!, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com',
    person_profiles: 'identified_only',
    // posthog-js's own default, pinned: first touch is kept exactly this long
    // (FIRST_TOUCH_TTL_MS in src/lib/client-attribution.ts)
    cookie_expiration: 365,
    capture_pageview: false,
    capture_pageleave: true,
    capture_heatmaps: true,
    capture_dead_clicks: true,
    capture_performance: true,
    // Error tracking. JavaScript exceptions on a product or checkout page are
    // otherwise invisible: the reader leaves and nothing records why.
    capture_exceptions: true,
    // PostHog stamps the page address on every event. A paid session_id, a
    // signed token, its expiry or an email in that address leaves as
    // "redacted", and a visit that loads with one records no replay (src/lib/no-track.ts).
    before_send: scrubAnalyticsEvent,
    disable_session_recording: carriesPrivateParams(window.location.href),
    session_recording: {
      maskAllInputs: true,
      maskTextSelector: '[data-private]',
    },
  })
}
