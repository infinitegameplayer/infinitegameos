import type { Metadata } from 'next'
import { AnalyticsChoice } from '@/components/AnalyticsChoice'
import { FEED_TYPES } from '@/lib/metadata'

// Privacy for infinitegameos.io. King-directed 2026-09-29 with the Charter
// build: the site collected emails for its Updates list with no privacy page,
// and the Charter signup now passes an email to Side Quest HQ. Every line here
// is checked against the code that does the thing: igos-subscribe,
// charter-signup, instrumentation-client.ts, UmamiAnalytics and no-track.ts.
// The 15-Hour Week paragraphs (Jarvis-drafted 2026-12-27) are checked against
// src/lib/town and Anthropic's retention article 7996866, read that day.
// The server-record paragraph (King-approved 2026-11-27) is checked against
// src/lib/agent-log/row.ts: path without query, ts, kind, the reduced browser
// string, referrer_host, country and visitor_day; no column holds the address.
// Outward, the Side Quest HQ list is the Side Quest Letter (King-ruled).

const URL = 'https://www.infinitegameos.io/privacy'

const DESCRIPTION =
  'What infinitegameos.io collects, why and where it goes: the Updates list, the Your AI’s Charter signup, The 15-Hour Week and site analytics.'

export const metadata: Metadata = {
  title: 'Privacy',
  description: DESCRIPTION,
  openGraph: {
    type: 'website',
    siteName: 'Infinite Game OS',
    locale: 'en_US',
    title: 'Privacy',
    description: DESCRIPTION,
    url: URL,
    images: ['/opengraph-image'],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/twitter-image'],
    title: 'Privacy',
    description: DESCRIPTION,
  },
  alternates: {
    canonical: URL,
    types: {
      ...FEED_TYPES,
      'text/markdown': 'https://www.infinitegameos.io/markdown/privacy',
    },
  },
}

const sections = [
  {
    h: 'Infinite Game OS updates',
    p: [
      'When you subscribe to updates, we collect your email address and, if you give it, your first name. They are stored in our own database and with Resend, the service that sends the emails. You get a welcome email, then updates as they ship. A sign-up that looks automated is marked as possible spam. A person reads it before anything is sent.',
    ],
  },
  {
    h: 'Your AI’s Charter',
    p: [
      'The signup on the Charter page sends your email address and first name to Side Quest HQ, Lane Belone’s business. Side Quest HQ sends you the file, the companion guide, three short follow-up emails, every new version of the file and the Side Quest Letter. From there, the Side Quest HQ privacy policy at sidequesthq.co/privacy applies.',
    ],
  },
  {
    h: 'The 15-Hour Week',
    p: [
      'When you answer the question on that page, your sentence goes to Claude, an AI made by Anthropic, which picks a kind of place and a short name for it. It also checks that the sentence is fit to show as a place and whether the person writing may need help. We do not store your sentence or the answer to either check, and we do not make recordings of visits to that page. We keep the place, its name, the time, which card brought you, if one did, and the short tag on the link you followed, if it had one. Your browser keeps a key to your place, so you can remove it. Anthropic deletes what it receives this way within 30 days, keeps what its safety systems flag for longer and does not train its models on it by default.',
      'To keep the page from being flooded, we count answers for one day with a marker made from your IP address. The address itself is not stored, and the marker cannot be traced back once the day ends. The page is meant for people 13 and older. Removing a place takes it out of the town, and a picture already shared may stay in other apps for a while.',
    ],
  },
  {
    h: 'Analytics',
    p: [
      'This site uses Umami and PostHog to understand how people find and use it: pages viewed, clicks and, in PostHog, recordings of how a page is used, with everything typed into a form masked. PostHog keeps an identifier in your browser. Umami sets no cookies. The site also keeps a short note in your browser of how you first arrived (a link’s campaign tags and the site that sent you) for up to a year, and passes it along when you follow a link to lanebelone.com or sidequesthq.co.',
      'When you sign up for updates or for the Charter, your email is linked to your analytics activity, so we can see which pages lead to a signup. We also keep how you arrived with your signup, so we can see how people find us. Neither tool runs on the email preferences page.',
      'Our server also keeps a short record of each page request: the page, the time, the kind of software that asked for it (a browser, a search engine or an AI agent), the browser family, the site that linked to it, the country and a marker that changes every day. The same marker is used on lanebelone.com, sidequesthq.co and infinitegameos.io, so a path between the three sites can be counted within a day. The record holds no name or email, but if your email is linked to your analytics activity, we could match the two by the time of a visit. Our own database keeps no IP address. In its place we keep a marker that changes every day. We keep each record for no more than a year. After 90 days we remove the country and the marker from visits by people.',
    ],
  },
  {
    h: 'Your choice',
    p: [
      'You can turn analytics off here. That stops Umami and PostHog in this browser and clears the identifier and the note of how you first arrived. It does not reach what was recorded before. If your browser sends Global Privacy Control, analytics is already off.',
      'The choice stays in this browser and covers this site. lanebelone.com and sidequesthq.co each have their own switch. The short server record described above keeps running, since it holds no name or email.',
    ],
  },
  {
    h: 'Leaving',
    p: [
      'Every update carries an unsubscribe link. The preferences page lets you choose what you receive. To have your details removed entirely, write to the address below.',
    ],
  },
  {
    h: 'Who handles it for us',
    p: [
      'A few companies handle information for us so the site can work. Vercel hosts the site, and its bot check reads details of your browser when you send a form, to tell a person from a script. Supabase hosts our database. Resend sends our emails and keeps your name and email address if you join a list. Umami and PostHog provide the analytics described above. Each of them can see your IP address when your browser reaches it.',
    ],
  },
  {
    h: 'We do not sell your data',
    p: ['Your information is never sold, rented or shared with anyone for their marketing.'],
  },
]

const webPageSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: 'Privacy',
  description: metadata.description,
  url: URL,
  license: 'https://creativecommons.org/licenses/by/4.0/',
  isPartOf: { '@id': 'https://www.infinitegameos.io/#website' },
  publisher: { '@id': 'https://www.infinitegameos.io/#website' },
}

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.infinitegameos.io' },
    { '@type': 'ListItem', position: 2, name: 'Privacy', item: URL },
  ],
}

export default function PrivacyPage() {
  return (
    <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
    <article style={{ paddingTop: '7rem' }}>
      <div className="section">
        <div className="prose">
          <p className="label" style={{ marginBottom: '1rem' }}>
            Privacy
          </p>
          <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', marginBottom: '0.75rem' }}>Privacy</h1>
          <p style={{ color: 'var(--color-muted)', fontSize: '0.9rem' }}>Effective date: January 2027</p>
          {sections.map((s) => (
            <section key={s.h}>
              <h2>{s.h}</h2>
              {s.p.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
              {s.h === 'Your choice' && <AnalyticsChoice />}
            </section>
          ))}
          <h2>Contact</h2>
          <p>
            Questions about this page or your data go to{' '}
            <a href="mailto:play@infinitegameos.io">play@infinitegameos.io</a>.
          </p>
        </div>
      </div>
    </article>
    </>
  )
}
