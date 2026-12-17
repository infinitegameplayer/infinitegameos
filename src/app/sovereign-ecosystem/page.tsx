import type { Metadata } from 'next'
import { FEED_TYPES } from '@/lib/metadata'
import Link from 'next/link'
import SectionReveal from '@/components/SectionReveal'
import InteriorArt from '@/components/design/InteriorArt'
import SkyWord from '@/components/design/SkyWord'
import CharterCallout from '@/components/CharterCallout'
import { UpdatesBar } from '@/components/LabThread'
import { sovereignEcosystemFaqs } from '@/lib/page-data'
import {
  upstreamVersion,
  upstreamUpdatedAt,
  dualDistributionCount,
} from '@/lib/upstream'
import { sqhqOrgRef } from '@/lib/identity'

export const metadata: Metadata = {
  title: {
    absolute: 'Sovereign Ecosystem. Obsidian + Claude Code Workspace Template',
  },
  description:
    'The Sovereign Ecosystem is a foundational Obsidian + Claude Code workspace template. Directory structure, governance scaffolding, North Star template, a working skill set and safety checks that come with tests that prove they work. The three-tier stack origin for sovereign-first AI practitioners.',
  openGraph: {
    type: 'website',
    siteName: 'Infinite Game OS',
    locale: 'en_US',
    title: 'Sovereign Ecosystem. Obsidian + Claude Code Workspace Template',
    description:
      'The Sovereign Ecosystem is a foundational Obsidian + Claude Code workspace template. Directory structure, governance scaffolding, North Star template, a working skill set and safety checks that come with tests that prove they work. The three-tier stack origin for sovereign-first AI practitioners.',
    url: 'https://www.infinitegameos.io/sovereign-ecosystem',
    images: ['/opengraph-image'],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/twitter-image'],
    title: 'Sovereign Ecosystem. Obsidian + Claude Code Workspace Template',
    description: 'The Sovereign Ecosystem is a foundational Obsidian + Claude Code workspace template. Directory structure, governance scaffolding, North Star template, a working skill set and safety checks that come with tests that prove they work. The three-tier stack origin for sovereign-first AI practitioners.',
  },
  alternates: {
    canonical: 'https://www.infinitegameos.io/sovereign-ecosystem',
    types: {
      ...FEED_TYPES,
      'text/markdown': 'https://www.infinitegameos.io/markdown/sovereign-ecosystem',
    },
  },
}

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: sovereignEcosystemFaqs.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: { '@type': 'Answer', text: item.a },
  })),
}

const articleSchema = {
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: 'Sovereign Ecosystem. Foundational Obsidian + Claude Code Template',
  description:
    'The Sovereign Ecosystem is a foundational Obsidian + Claude Code workspace template. Directory structure, governance scaffolding, North Star template, a working skill set and safety checks that come with tests that prove they work. The three-tier stack origin for sovereign-first AI practitioners.',
  author: { '@id': 'https://infinitegameos.io/#person' },
  publisher: { '@id': 'https://www.infinitegameos.io/#organization' },
  image: 'https://www.infinitegameos.io/opengraph-image',
  url: 'https://www.infinitegameos.io/sovereign-ecosystem',
  mainEntityOfPage: 'https://www.infinitegameos.io/sovereign-ecosystem',
  license: 'https://creativecommons.org/licenses/by/4.0/',
  datePublished: '2026-05-05',
  dateModified: upstreamUpdatedAt,
}

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.infinitegameos.io' },
    {
      '@type': 'ListItem',
      position: 2,
      name: 'Sovereign Ecosystem',
      item: 'https://www.infinitegameos.io/sovereign-ecosystem',
    },
  ],
}

const offerSchema = {
  '@context': 'https://schema.org',
  '@type': 'Offer',
  name: 'Sovereign Ecosystem Install Session',
  description: 'Two 1-hour sessions with Lane to set up your Sovereign Ecosystem.',
  url: 'https://www.sidequesthq.co/sovereign-ecosystem-install',
  price: '247',
  priceCurrency: 'USD',
  availability: 'https://schema.org/InStock',
  seller: sqhqOrgRef,
}

export default function SovereignEcosystemPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(offerSchema) }}
      />

      <article className="iart" style={{ paddingTop: '7rem' }}>
        <InteriorArt lean="agentic" />
        <header className="section" style={{ paddingBottom: '2rem' }}>
          <SectionReveal>
            <p className="label" style={{ marginBottom: '1rem' }}>
              Sovereign Ecosystem
            </p>
            <h1
              style={{
                fontSize: 'clamp(2rem, 5vw, 3.5rem)',
                maxWidth: '24ch',
                marginBottom: '1.5rem',
              }}
            >
              The foundational <SkyWord kind="line">workspace</SkyWord> template
            </h1>
            <p
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: '1.1rem',
                color: 'var(--color-muted)',
                maxWidth: '56ch',
                lineHeight: 1.7,
              }}
            >
              A starting point for your sovereign Obsidian and Claude Code
              workspace. Directory structure, governance scaffolding and a
              working skill set. Encouraged, not required.
            </p>
          </SectionReveal>
        </header>

        <div className="section" style={{ paddingTop: '1rem' }}>

          <SectionReveal>
            <div
              style={{
                marginBottom: '3rem',
                padding: '2rem',
                border: '1px solid var(--color-border)',
                borderRadius: '0.5rem',
                maxWidth: '56ch',
              }}
            >
              <p className="label" style={{ marginBottom: '1rem' }}>
                Get the template
              </p>
              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: '0.95rem',
                  color: 'var(--color-muted)',
                  lineHeight: 1.65,
                  marginBottom: '1.5rem',
                }}
              >
                The foundational Obsidian and Claude Code workspace template.
                Download the ZIP or clone the repo. Your workspace, your terms.
              </p>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
                <a
                  href="https://github.com/InfiniteGamePlayer/sovereign-ecosystem/archive/refs/heads/master.zip"
                  className="btn-accent"
                >
                  Download ZIP
                </a>
                <a
                  href="https://github.com/InfiniteGamePlayer/sovereign-ecosystem"
                  className="btn-outline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View on GitHub
                </a>
              </div>
              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: '0.8rem',
                  color: 'var(--color-muted)',
                  marginBottom: '0.5rem',
                }}
              >
                Or clone directly:
              </p>
              <pre
                style={{
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid var(--color-border)',
                  borderRadius: '0.375rem',
                  padding: '0.75rem 1rem',
                  fontSize: '0.8rem',
                  fontFamily: 'monospace',
                  overflowX: 'auto',
                  margin: 0,
                }}
              >
                <code>git clone https://github.com/InfiniteGamePlayer/sovereign-ecosystem.git</code>
              </pre>
            </div>
          </SectionReveal>

          <SectionReveal delay={30}>
            <div
              style={{
                marginBottom: '3rem',
                padding: '2rem',
                border: '1px solid var(--color-border)',
                borderRadius: '0.5rem',
                maxWidth: '56ch',
              }}
            >
              <p className="label" style={{ marginBottom: '1rem' }}>
                Read the guides
              </p>
              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: '0.95rem',
                  color: 'var(--color-muted)',
                  lineHeight: 1.65,
                  marginBottom: '1.5rem',
                }}
              >
                Two PDFs cover the full build. Quick Start walks the install. Build Sequence walks the ten sessions that follow. Direct downloads here. Both also ship inside the repo at <code style={{ fontSize: '0.875em' }}>Getting Started/</code>. Read first, install when you are ready.
              </p>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <a
                  href="https://www.sidequesthq.co/downloads/sovereign-ecosystem-quick-start-guide.pdf"
                  className="btn-soft-accent"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Quick Start Guide (PDF)
                </a>
                <a
                  href="https://www.sidequesthq.co/downloads/sovereign-ecosystem-session-guide.pdf"
                  className="btn-outline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Build Sequence (PDF)
                </a>
              </div>
            </div>
          </SectionReveal>

          {/* A taste, quoted word for word from the README that ships in the repo
              (Web Strategy Codex V.16). Same shape as the skill-page taste. */}
          <SectionReveal>
            <section style={{ marginBottom: '3rem', maxWidth: '56ch' }}>
              <h2 className="label" style={{ marginBottom: '1rem' }}>
                From inside the README
              </h2>
              <blockquote
                style={{
                  margin: 0,
                  padding: '0.25rem 0 0.25rem 1.25rem',
                  borderLeft: '2px solid var(--color-accent)',
                }}
              >
                {[
                  'your files are yours, your structure is yours and your AI should work inside your world rather than pulling you into someone else\'s.',
                  'This is meant to become lived infrastructure, not admired architecture.',
                  'The Foundation is meant to be edited. The Constitution is yours. The codices are yours. The governance layer is yours.',
                  'Build now. Iterate toward the horizon.',
                ].map(line => (
                  <p
                    key={line}
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '1.2rem',
                      lineHeight: 1.6,
                      color: 'var(--color-text)',
                      margin: '0 0 0.5rem',
                    }}
                  >
                    {line}
                  </p>
                ))}
              </blockquote>
              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: '0.85rem',
                  color: 'var(--color-muted)',
                  marginTop: '0.85rem',
                  marginBottom: 0,
                }}
              >
                From the README that ships in the repo, release {upstreamVersion}, word for word.
              </p>
            </section>
          </SectionReveal>

          <div className="prose">
            <SectionReveal delay={60}>
              <h2>What it is</h2>
              <p>
                The Sovereign Ecosystem is a foundational template for an
                Obsidian and Claude Code workspace. It gives your sovereign
                setup its initial shape: the directory structure, the governance
                scaffolding, a North Star template and the working skill set
                needed to get a vault running.
              </p>
              <p>
                It is not the system. It is the starting conditions. Every
                practitioner who uses it ends up somewhere different. The
                template is the bone structure. You bring the muscle.
              </p>
              <p>
                This is the three-tier stack origin. Named live in an
                AI for Livin&apos; Workshop by an attendee mid-demo. Foundation,
                reader/editor, AI interface. Each layer swappable. The
                Sovereign Ecosystem is layer one.
              </p>
            </SectionReveal>

            <SectionReveal delay={100}>
              <h2>What it ships</h2>
              <ul>
                <li>
                  <strong>Council Chamber.</strong> Governance, codices, skills
                  and protocols. The structural core that keeps the workspace
                  coherent over time.
                </li>
                <li>
                  <strong>Library.</strong> A North Star template at
                  <code style={{ fontSize: '0.875em', marginLeft: '0.25rem' }}>Library/North Star.md</code>,
                  a transcripts folder and a references folder. The long-horizon
                  context layer.
                </li>
                <li>
                  <strong>Inbox.</strong> The capture surface. Raw input lands
                  here before it gets organized. The daily funnel.
                </li>
                <li>
                  <strong>Sovereign Command and Capture.</strong> The live
                  signal surface for what is active right now and the daily
                  capture surface for the small stuff.
                </li>
                <li>
                  <strong>A working skill set, not a starter one.</strong>{' '}
                  Governance, plan execution, parallel research, session
                  closeout, archival and backup. A skill that every build needs
                  ships in the box, because a Foundation that sends you
                  shopping mid-onboarding is not a foundation. Skills built past
                  template scope live on this site as installable plugins and
                  bundles instead.
                </li>
                <li>
                  <strong>Guards that ship with their proof.</strong> Hooks that
                  refuse an unapproved deletion, ask before a connected service
                  acts outside your vault, catch encoding corruption and flag
                  links left dangling after a move. Others name every edit to a
                  file your sessions trust, from any tool, refuse a commit that
                  would sweep up another session&apos;s unfinished work and ask
                  before a git command that throws work away. The browser skill
                  refuses to fetch your own machine or network when a page hands
                  it a local address. Every one travels with
                  a control that fires it, because a guard you have read is not
                  a guard you have fired. Continuous integration runs those
                  controls on every change, and runs a negative control that
                  replays each test against a hook that does nothing. A test
                  that still passes then was proving nothing, and it fails the
                  build.
                </li>
              </ul>
              <p>
                The repo trimmed to foundational scope at v2.4.0 and has been
                hardening since. It still trims. Doctrine that gets declared and
                never used is retired rather than carried, because a reader with
                no way to tell which parts carry weight ends up treating all of
                it as though it does. {dualDistributionCount} skills now ship inside the
                template and also install from this site as standalone plugins.
                Everything that grew past template scope lives here instead.
              </p>
              <p>
                Current release: <strong>{upstreamVersion}</strong>. Each
                release carries an update package written as specification plus
                test rather than a patch, so a vault you have already
                customized can still take the change. The update check inside
                the template reads those packages for you. Before 3.26.0 it
                fetched an address that never held them, so if you installed
                earlier, read the changelog from your version forward and apply
                3.26.0 and 3.26.1 by hand once. From 3.26.1 the first check
                starts from the version you installed. On a Mac, take 3.26.2:
                until then two warning hooks checked nothing on a stock Mac,
                and the template's checks now fire every hook on one.
              </p>
            </SectionReveal>

            <SectionReveal delay={140}>
              <h2>The three-tier stack</h2>
              <p>
                The stack has three layers. Each one is swappable.
              </p>
              <p>
                The Sovereign Ecosystem is the file structure and the templates.
                The opinionated foundation that gives the system its shape.
                Obsidian is the reader and editor. It turns those files into
                something you can navigate, search and annotate by hand.
                Claude Code, or Codex, or any future agentic interface, is the
                AI that can read, edit and restructure any of it on your
                instruction.
              </p>
              <p>
                One layer holds the structure. One translates the files for
                human navigation. One brings the AI intelligence. Swap any layer
                and the others survive. That durability comes from building on
                an open foundation instead of a closed platform.
              </p>
              <p>
                The full architectural case is at{' '}
                <Link href="/concepts/data-sovereignty">Data Sovereignty</Link>.
              </p>
            </SectionReveal>

            <SectionReveal delay={180}>
              <h2>The build sequence</h2>
              <p>
                The repo ships two guides as markdown files inside the
                workspace.
              </p>
              <p>
                The Quick Start Guide is the install foundation. It walks you
                from first software install through vault setup, AI adapter
                connection and first activation. Work top to bottom. Each
                section has an exit condition before you move on.
              </p>
              <p>
                The Build Sequence is the session-by-session guide. It opens
                with how to run a session, which is the same loop every time:
                one session per tab, read the explainer, do the work, run
                closeout. Then ten
                sessions, each one adding a layer. Session 0 confirms your
                environment and locates your starting point. Session 1 builds
                the first working bridge between you, your files and your AI.
                Sessions 2 and 3 bring governance and the context layer online.
                Sessions 4 through 6 activate the operating loops and open the
                expansion layer with discernment. Sessions 7 through 9 bring
                the command surface live, align your North Star and run the
                first real capture loop. Session 9 closes when the daily loop
                proves itself with one real alive idea.
              </p>
              <p>
                Do not force the whole thing into one afternoon. Each session
                is meant to land before the next one begins.
              </p>
            </SectionReveal>

            <SectionReveal delay={220}>
              <h2>Source Harvest as a primary entry point</h2>
              <p>
                The{' '}
                <Link href="/skills/source-harvest">Source Harvest</Link>{' '}
                skill is built to harvest any external repo at source level.
                The Sovereign Ecosystem repo is a natural first target.
              </p>
              <p>
                Install the repo, then run a Source Harvest over it. The skill
                classifies each governance file, protocol, codex and skill
                against your existing setup. Adopt what fills a gap. Enrich
                what improves on what you already have. Defer what does not yet
                apply. Ignore what already lives in your system. The harvest
                turns the template into your template.
              </p>
              <p>
                Veterans who already have a vault do not need to start from the
                template. A Source Harvest of the repo gives them the same
                signal without the full install.
              </p>
            </SectionReveal>

            <SectionReveal delay={260}>
              <h2>The North Star</h2>
              <p>
                The repo ships a North Star template at{' '}
                <code>Library/North Star.md</code>. Fill it in once. Revisit
                it often. Once it lives in your system, the AI organizes
                day-to-day work around it and you stop carrying the trajectory
                in your head.
              </p>
              <p>
                The philosophy behind the North Star, what goes in it, how the
                Anti-Vision pairs with it, and why the quest framing matters
                more than task language, is covered in full at{' '}
                <Link href="/concepts/the-north-star">The North Star</Link>.
                The repo gives the practical scaffold. The concept page covers
                the reasoning.
              </p>
            </SectionReveal>
          </div>

          <SectionReveal delay={300}>
            <section style={{ marginTop: '4rem' }}>
              <p className="label" style={{ marginBottom: '1.5rem' }}>
                Common questions
              </p>
              <div
                style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}
              >
                {sovereignEcosystemFaqs.map((item) => (
                  <div key={item.q} className="card">
                    <h3
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: '1rem',
                        fontWeight: 600,
                        marginBottom: '0.5rem',
                      }}
                    >
                      {item.q}
                    </h3>
                    <p
                      style={{
                        fontFamily: 'var(--font-body)',
                        fontSize: '0.875rem',
                        color: 'rgba(226, 232, 240, 0.7)',
                        lineHeight: 1.65,
                      }}
                    >
                      {item.a}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </SectionReveal>

          <SectionReveal delay={340}>
            <section style={{ marginTop: '4rem', marginBottom: '4rem', maxWidth: '64ch' }}>
              <p className="label" style={{ marginBottom: '1.5rem' }}>From the field</p>
              <blockquote
                style={{
                  borderLeft: '2px solid var(--color-accent)',
                  paddingLeft: '1.5rem',
                  margin: 0,
                }}
              >
                <p
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: '1rem',
                    color: 'rgba(226, 232, 240, 0.85)',
                    lineHeight: 1.8,
                    fontStyle: 'italic',
                    marginBottom: '1rem',
                  }}
                >
                  &ldquo;Lane Belone built something I didn&apos;t know was possible. An AI interface that lives on my own computer, in my own files, in my own vault. Not in the cloud. Not on someone else&apos;s server. Mine. It knows me because I have taught it, and what I have taught it stays with me. [&hellip;] What he has built is not an AI assistant. It is an AI companion &mdash; one that earns trust over time, that holds your story with discretion and intelligence. I am 62 years old. I have met a lot of people and used a lot of tools. I do not impress easily. Lane Belone impressed me.&rdquo;
                </p>
                <p
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: '0.8125rem',
                    color: 'var(--color-muted)',
                    letterSpacing: '0.01em',
                  }}
                >
                  Frank A. / Sovereign Ecosystem Install
                </p>
              </blockquote>
            </section>
          </SectionReveal>

          <SectionReveal delay={360}>
            <div
              style={{
                marginTop: '4rem',
                padding: '2rem',
                border: '1px solid var(--color-border)',
                borderRadius: '0.5rem',
                maxWidth: '56ch',
              }}
            >
              <p className="label" style={{ marginBottom: '1rem' }}>
                Get the template
              </p>
              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: '0.95rem',
                  color: 'var(--color-muted)',
                  lineHeight: 1.65,
                  marginBottom: '1.5rem',
                }}
              >
                Free and open. One download, your workspace, your terms. Using
                the Sovereign Ecosystem is encouraged. It is not required. If
                you already have a vault, a{' '}
                <Link href="/skills/source-harvest">Source Harvest</Link> of
                the repo gives you the same signal.
              </p>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
                <a
                  href="https://github.com/InfiniteGamePlayer/sovereign-ecosystem/archive/refs/heads/master.zip"
                  className="btn-accent"
                >
                  Download ZIP
                </a>
                <a
                  href="https://github.com/InfiniteGamePlayer/sovereign-ecosystem"
                  className="btn-outline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Browse the source on GitHub
                </a>
              </div>
            </div>
          </SectionReveal>

          <SectionReveal delay={380}>
            <div
              className="shimmer-card"
              style={{
                marginTop: '2rem',
                marginBottom: '2rem',
                padding: '2rem',
                maxWidth: '56ch',
              }}
            >
              <p className="label" style={{ marginBottom: '1rem' }}>
                Install Session
              </p>
              <h3
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.25rem',
                  fontWeight: 600,
                  marginBottom: '1rem',
                }}
              >
                Want help installing this?
              </h3>
              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: '0.95rem',
                  color: 'var(--color-muted)',
                  lineHeight: 1.65,
                  marginBottom: '1.5rem',
                }}
              >
                Two sixty-minute sessions with Lane to get the Ecosystem
                standing on its own in your workspace. Some Pioneers solo
                the install. Some prefer a hand.
              </p>
              <a
                href="https://www.sidequesthq.co/sovereign-ecosystem-install"
                className="btn-soft-accent"
                target="_blank"
                rel="noopener noreferrer"
              >
                Book the Install →
              </a>
              {/* The AI work's one invitation sentence (King-ruled 2026-12-17). It
                  lands on the Private Advisory page's form. */}
              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: '0.95rem',
                  color: 'var(--color-muted)',
                  lineHeight: 1.65,
                  marginTop: '1.5rem',
                  marginBottom: 0,
                }}
              >
                Already working with AI and looking for structure beneath it?{' '}
                <a
                  href="https://www.sidequesthq.co/one-on-one#inquiry"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--color-accent)' }}
                >
                  Start a conversation with Lane.
                </a>
              </p>
            </div>
          </SectionReveal>

          <SectionReveal delay={390}>
            <CharterCallout bar="none" body="The Sovereign Ecosystem gives your AI a place to work. Your AI’s Charter tells it how to work with you: what it runs on its own, what it asks you first and how it acts in your name. One free file, and it sits beside any template." />
            <UpdatesBar />
          </SectionReveal>

          <SectionReveal delay={400}>
            <div
              style={{
                marginTop: '3rem',
                display: 'flex',
                gap: '1rem',
                flexWrap: 'wrap',
              }}
            >
              <Link href="/concepts/data-sovereignty" className="btn-soft-accent">
                Data Sovereignty
              </Link>
              <Link href="/concepts/the-north-star" className="btn-outline">
                The North Star
              </Link>
              <Link href="/concepts/ai-second-brain" className="btn-outline">
                The AI Second Brain
              </Link>
              <Link href="/skills/source-harvest" className="btn-outline">
                Source Harvest
              </Link>
            </div>
          </SectionReveal>
        </div>
      </article>
    </>
  )
}
