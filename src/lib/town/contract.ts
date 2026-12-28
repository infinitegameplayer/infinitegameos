// The one agreement between the page, its two routes and the storage behind
// them. Nothing here holds a visitor's sentence, because nothing keeps it.

export type PublicPlace = { id: string; kind: string; label: string }

// GET /api/town, or /api/town?beside=<id> from a browser that holds a place
export type TownView = {
  places: PublicPlace[]
  total: number
  open: boolean
  // Whether the asked-for place still stands, and who moved in next door to it.
  beside?: { live: boolean; nextDoor: PublicPlace | null }
}

// POST /api/town
export type AnswerRequest = {
  text: string
  // The place whose card brought them here.
  parent?: string
  // A short tag from the link he shared, such as ?via=linkedin.
  via?: string
}
export type AnswerRefusal = 'closed' | 'empty' | 'long' | 'visitor' | 'full' | 'unavailable'
export type AnswerResponse =
  // care: the reader thought this person may be in danger. Shown once, never kept.
  | { ok: true; place: PublicPlace; secret: string; care?: true }
  | { ok: false; why: AnswerRefusal }

// POST /api/town/remove
export type RemoveRequest = { secret: string }
export type RemoveResponse = { ok: boolean }

// The page itself, its card pages and the pictures shared with them.
export const TOWN_PATH = '/15-hour-week'
export const cardPath = (id: string) => `${TOWN_PATH}/next-door/${id}`
export const TOWN_PICTURE = '/town/town.jpg'
export const cardPicture = (kind: string) => `/town/cards/${kind}.jpg`

export const PLACE_ID = /^[a-z0-9]{10}$/
export const VIA_TAG = /^[a-z0-9-]{1,24}$/
