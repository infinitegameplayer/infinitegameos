// The whole daylight page, rendered on the server. Both routes use it.
import { artKit } from './art-kit'
import TownLiving from './TownLiving'
import type { PublicPlace } from '@/lib/town/contract'
import './town.css'

export default function TownPage({ neighbor, cardId }: { neighbor?: PublicPlace | null; cardId?: string }) {
  const art = artKit()
  return (
    <div className="town-page">
      <style dangerouslySetInnerHTML={{ __html: art.css }} />
      <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: art.svg }} />
      <div className="town-day">
        <div className="town-wrap">
          <header className="town-head">
            <p className="town-lede">
              You work Tuesday, Wednesday and Thursday. Five hours a day. Everything you need is covered.{' '}
              <span>It&rsquo;s Friday morning.</span>
            </p>
            <h1>What do you do first?</h1>
            <svg className="town-rule" viewBox="0 0 84 10" aria-hidden="true">
              <path d="M2 6 C14 1 24 9 38 5 S62 1 70 6 S80 7 82 4" fill="none" stroke="#c9a84c" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </header>
          <TownLiving lots={art.lots} neighbor={neighbor} cardId={cardId} />
          <footer className="town-foot">
            <p className="town-note">
              In 1930, John Maynard Keynes{' '}
              <a href="https://www.lanebelone.com/blog/f/its-friday-morning">pictured a fifteen-hour week</a>, a hundred years on. That&rsquo;s 2030.
            </p>
            {/* Drafted for him 2026-12-27, approved by him 2026-12-28. */}
            <p className="town-note">The Infinite Game is played so the playing can go on. A free Friday is a good place to begin.</p>
            <a href="https://www.sidequesthq.co/one-alive-thing?from=igos-town">Try One Alive Thing, free</a>
          </footer>
        </div>
      </div>
    </div>
  )
}
