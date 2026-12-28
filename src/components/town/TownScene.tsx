// The drawing: the land, then whatever stands on each lot, back to front.
import { useEffect, useRef, type CSSProperties } from 'react'
import { isKindId } from '@/lib/town/kinds'
import type { PublicPlace } from '@/lib/town/contract'
import type { Lot, Lots } from './art-kit'

export type Standing = { mine?: PublicPlace; neighbor?: PublicPlace; open: 1 | 2 | null; others: PublicPlace[] }

// The drawing's gentle motion repaints all of it, which keeps a processor busy
// the whole time. So it moves for a while when it comes into view or someone
// opens a place, then rests where it is, and it rests off screen.
const MOVES_FOR_MS = 20_000

function useRest(wake: string) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const rest = () => el.style.setProperty('--town-play', 'paused')
    const watch = new IntersectionObserver(([entry]) => {
      clearTimeout(timer)
      if (!entry.isIntersecting) return rest()
      el.style.setProperty('--town-play', 'running')
      timer = setTimeout(rest, MOVES_FOR_MS)
    })
    watch.observe(el)
    return () => {
      clearTimeout(timer)
      watch.disconnect()
    }
  }, [wake])
  return ref
}

type Item = { lot: Lot; key: string; href: string }

// Lots 1 and 2 are kept for the visitor and the place next door, so nothing
// already drawn has to move when someone opens a place.
function arrange(lots: Lot[], { mine, neighbor, open, others }: Standing): Item[] {
  const href = (p: PublicPlace) => `#place-${isKindId(p.kind) ? p.kind : 'cottage'}`
  const rest = others.slice()
  const items: Item[] = []
  for (const lot of [...lots].sort((a, b) => a.n - b.n)) {
    let place: PublicPlace | undefined
    if (lot.n === open) items.push({ lot, key: `open-${lot.n}`, href: '#lot-open' })
    else if (lot.n === 1) place = mine
    else if (lot.n === 2) place = neighbor
    else place = rest.shift()
    if (place) items.push({ lot, key: `${lot.n}-${place.id}`, href: href(place) })
  }
  // Every place stands on a line three quarters of its width below its top.
  return items.sort((a, b) => a.lot.y + a.lot.w * 0.75 - (b.lot.y + b.lot.w * 0.75))
}

function Drawing({ className, viewBox, land, items, label }: {
  className: string
  viewBox: string
  land: string
  items: Item[]
  label: string
}) {
  const [x, y, width, height] = land.split(/\s+/).map(Number)
  const [gx, gy, gw, gh] = viewBox.split(/\s+/).map(Number)
  return (
    <svg className={`town-art ${className}`} viewBox={viewBox} preserveAspectRatio="xMidYMid slice" role="img" aria-label={label}>
      <use href="#land" x={x} y={y} width={width} height={height} />
      {items.map(({ lot, key, href }) => (
        <g key={key} className="town-arrive">
          <use
            href={href}
            x={lot.x}
            y={lot.y}
            width={lot.w}
            height={(lot.w * 5) / 6}
            style={{ '--sun-right': lot.sun === 'right' ? 1 : 0, '--sun-left': lot.sun === 'left' ? 1 : 0, '--tw-pen': lot.pen } as CSSProperties}
          />
        </g>
      ))}
      <rect className="tw-grain" x={gx} y={gy} width={gw} height={gh} />
    </svg>
  )
}

export default function TownScene({ lots, standing }: { lots: Lots; standing: Standing }) {
  const ref = useRest(`${standing.mine?.id} ${standing.neighbor?.id}`)
  const named = [standing.mine, standing.neighbor, ...standing.others].filter(Boolean).length
  const label = named
    ? 'A drawing of the town at sunrise, with places beside a river and a footpath. The newest are listed below.'
    : 'A wide valley at sunrise. A river and a footpath wind toward the light.'
  return (
    <div className="town-print" ref={ref}>
      <Drawing className="town-wide" viewBox={lots.viewBox} land={lots.viewBox} items={arrange(lots.lots, standing)} label={label} />
      <Drawing className="town-narrow" viewBox={lots.phone.viewBox} land={lots.viewBox} items={arrange(lots.phone.lots, standing)} label={label} />
    </div>
  )
}
