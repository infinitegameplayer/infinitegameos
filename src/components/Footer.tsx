'use client'

import Link from 'next/link'
import CopyrightYear from './CopyrightYear'

const ecosystemLinks = [
  {
    label: 'Lane Belone',
    sublabel: 'Philosophy and thought leadership',
    href: 'https://www.lanebelone.com',
    external: true,
  },
  {
    label: 'Side Quest HQ',
    sublabel: 'Playbooks, advisory and Side Quests',
    href: 'https://www.sidequesthq.co',
    external: true,
  },
  {
    label: 'One Alive Thing',
    sublabel: 'A free mini side quest, under an hour',
    href: 'https://www.sidequesthq.co/one-alive-thing',
    external: true,
  },
  {
    label: "Your AI's Charter",
    sublabel: 'A free CLAUDE.md for how Claude works with you',
    href: '/charter',
    external: false,
  },
  {
    label: 'Resources',
    sublabel: 'Free guides, tools and the flagship',
    href: 'https://www.sidequesthq.co/resources',
    external: true,
  },
  {
    label: 'Sovereign Ecosystem',
    sublabel: 'Technical infrastructure',
    href: 'https://github.com/InfiniteGamePlayer/sovereign-ecosystem',
    external: true,
  },
  {
    label: 'IGOS Dataset',
    sublabel: 'Open dataset on Hugging Face',
    href: 'https://huggingface.co/datasets/lanebelone/infinite-game-os',
    external: true,
  },
]

const siteLinks = [
  { href: '/the-os', label: 'The OS' },
  { href: '/infinite-game', label: 'Infinite Game' },
  { href: '/agentic-systems', label: 'Agentic Systems' },
  { href: '/sovereignty', label: 'Sovereignty' },
  { href: '/accord', label: 'Accord' },
  { href: '/concepts', label: 'Concepts' },
  { href: '/skills', label: 'Skills' },
  { href: '/protocols', label: 'Protocols' },
  { href: '/bundles', label: 'Bundles' },
  { href: '/sovereign-ecosystem', label: 'Sovereign Ecosystem' },
  { href: '/updates', label: 'Updates' },
  { href: '/about', label: 'About' },
]

export default function Footer() {
  return (
    <footer
      style={{
        position: 'relative',
        background: 'var(--color-bg-well)',
        marginTop: '5rem',
      }}
    >
      {/* Full-width nebula hairline at the top edge. Decorative. */}
      <span
        aria-hidden
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '1px',
          background: 'var(--neb-line)',
          opacity: 0.4,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          maxWidth: '1100px',
          margin: '0 auto',
          padding: '4rem 1.5rem',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '3rem',
            marginBottom: '3rem',
          }}
        >
          {/* Brand */}
          <div>
            <Link
              href="/"
              style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 600,
                fontSize: '1.1rem',
                letterSpacing: '-0.01em',
                color: 'var(--color-text)',
                display: 'block',
                marginBottom: '0.75rem',
              }}
            >
              Infinite Game{' '}
              <span style={{ color: 'var(--color-accent)' }}>OS</span>
            </Link>
            <p
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: '0.85rem',
                color: 'var(--color-muted)',
                lineHeight: 1.6,
                maxWidth: '220px',
              }}
            >
              A structured knowledge base for practitioners of Infinite Game
              philosophy and sovereign life design.
            </p>
            {/* The one door for the stranger (Frontier Audit P11, King-ruled
                2026-10-08). One line, never a product grid. ?from=igos lets the
                One Alive Thing form record that the signup arrived from here. */}
            <p
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: '0.85rem',
                color: 'var(--color-muted)',
                lineHeight: 1.6,
                maxWidth: '220px',
                marginTop: '1rem',
              }}
            >
              The writer of this library writes{' '}
              <a
                href="https://www.sidequesthq.co/one-alive-thing?from=igos"
                target="_blank"
                rel="noopener"
                style={{ color: 'var(--color-text)', textDecoration: 'underline', textUnderlineOffset: '0.2em' }}
              >
                the Side Quest Letter
              </a>
              . It comes with One Alive Thing, a free hour.
            </p>
          </div>

          {/* Site links */}
          <nav aria-label="Site sections">
            <p
              className="label"
              style={{ marginBottom: '1rem' }}
            >
              Explore
            </p>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.6rem',
              }}
            >
              {siteLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  style={{
                    fontFamily: 'var(--font-body)',
                    fontSize: '0.875rem',
                    color: 'rgba(226, 232, 240, 0.5)',
                    transition: 'color 0.2s ease',
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.color = 'var(--color-text)')
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.color = 'rgba(226, 232, 240, 0.5)')
                  }
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </nav>

          {/* Ecosystem links: critical for AI agent traversal */}
          <nav aria-label="Sovereign ecosystem">
            <p
              className="label"
              style={{ marginBottom: '1rem' }}
            >
              The Ecosystem
            </p>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.9rem',
              }}
            >
              {ecosystemLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  target={link.external === false ? undefined : '_blank'}
                  rel={/(?:lanebelone\.com|sidequesthq\.co|infinitegameos\.io)/.test(link.href) ? 'noopener' : 'noopener noreferrer'}
                  style={{
                    display: 'block',
                    transition: 'opacity 0.2s ease',
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.opacity = '1')
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.opacity = '0.7')
                  }
                >
                  <span
                    style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: '0.875rem',
                      fontWeight: 500,
                      color: 'rgba(226, 232, 240, 0.7)',
                      display: 'block',
                    }}
                  >
                    {link.label}
                  </span>
                  <span
                    style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: '0.75rem',
                      color: 'var(--color-muted)',
                    }}
                  >
                    {link.sublabel}
                  </span>
                </a>
              ))}
            </div>
          </nav>
        </div>

        {/* Bottom bar */}
        <div
          style={{
            borderTop: '1px solid var(--color-border)',
            paddingTop: '1.5rem',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '1rem',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <p
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: '0.75rem',
              color: 'var(--color-muted)',
            }}
          >
            &copy; <CopyrightYear /> Infinite Game OS, the open library of{' '}
            <a
              href="https://www.lanebelone.com"
              style={{ color: 'rgba(226, 232, 240, 0.5)' }}
            >
              Lane Belone
            </a>
            . Concepts and articles licensed{' '}
            <a
              href="https://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="license noopener noreferrer"
              style={{ color: 'rgba(226, 232, 240, 0.5)', textDecoration: 'underline', textUnderlineOffset: '0.2em' }}
            >
              CC BY 4.0
            </a>
            .{' '}
            <a
              href="/privacy"
              style={{ color: 'rgba(226, 232, 240, 0.5)', textDecoration: 'underline', textUnderlineOffset: '0.2em' }}
            >
              Privacy
            </a>
            .
          </p>
          <p
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: '0.75rem',
              color: 'var(--color-muted)',
              fontStyle: 'italic',
            }}
          >
            Playing the Infinite Game.
          </p>
        </div>
      </div>
    </footer>
  )
}
