---
title: Keeping what a visitor types out of the session recorder and analytics
track: knowledge
area: privacy, analytics, posthog, umami
date: 2026-12-29
files:
  - src/components/town/TownLiving.tsx
  - src/components/town/town-guards.test.ts
  - src/components/CrossSiteLinkTracker.tsx
  - src/instrumentation-client.ts
---

## Context

`/15-hour-week` asks a visitor to type a sentence about their own life. The privacy page says we do not store it and do not record visits to that page. PostHog records sessions across the site and captures clicks on its own, so the page has to opt out.

## Guidance

Two guards, both in `TownLiving.tsx`. Keep both.

- **Stop the recorder when the page mounts.** `posthog.stopSessionRecording()` in an effect, behind `posthog.__loaded` and a `try`. A check on the first address is not enough: pages load in place, so a visit that began on another page arrives already recording.
- **Put `ph-no-capture` on the form.** PostHog's autocapture and recorder skip everything inside it, and `CrossSiteLinkTracker` sends no PostHog or Umami event for a link inside it.

Behind them, `maskAllInputs` in `instrumentation-client.ts` masks form fields site-wide. It is a floor, and it does not replace either guard.

Umami records no page content. It receives only page addresses and the events our code sends, so the rule there is plain: never put typed words in an event or an address.

`town-guards.test.ts` goes red when either guard is removed, and when a typed field on the page sits outside a `ph-no-capture` form. It renders on the server with `useEffect` run as declared, so it needs no browser.

## Why it matters

Losing a guard breaks nothing anyone can see. The page works, the tests elsewhere pass and typed words start reaching a recording while the privacy page says they do not.

## When to apply

Any page that asks for words a person would not want replayed. Add the guards, then extend the test to that component.

## Known limits, carried

- The test reads TownLiving alone. A new field in another component on the page needs its own assertion.
- The recorder stays stopped for the rest of that page load, including pages visited after this one.
