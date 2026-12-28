// The illustrator's kit, read from disk on the server. Only the lot positions
// reach the browser as data. The drawing sits in the HTML and in the page data
// after it; compressed, the whole page is about 115 KB.
import 'server-only'
import { readFileSync } from 'node:fs'
import path from 'node:path'

// A lot is where one place stands, in the units of the drawing's viewBox:
// x and y are the top left corner of the place, w is its width (the place
// symbols are 240 by 200). sun says which side the light falls on, and pen is the
// line weight that keeps the ink even on a small lot.
export type Lot = { n: number; x: number; y: number; w: number; sun: 'left' | 'right'; pen: number }
export type Lots = { viewBox: string; lots: Lot[]; phone: { viewBox: string; lots: Lot[] } }

const file = (name: string) => readFileSync(path.join(process.cwd(), 'src/components/town/art', name), 'utf8')

export function artKit(): { svg: string; css: string; lots: Lots } {
  return { svg: file('art.html'), css: file('art.css'), lots: JSON.parse(file('lots.json')) as Lots }
}
