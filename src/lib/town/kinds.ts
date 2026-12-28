// Every place the town can hold, and every word a label can use. A label is
// one noun from its kind, with at most one of that kind's own words in front.
// So the whole list below can be read before launch, and a stranger's own words
// never reach the page. King-approved 2026-12-27: kinds and labels may go live
// without him, from these lists only. Adding a word is a copy change: read it
// aloud in front of its noun first, the way a teenager would.

export type Family = 'make' | 'feed' | 'grow' | 'learn' | 'gather' | 'rest' | 'play'

export type Kind = {
  id: string
  family: Family
  // The first noun is the plain label.
  nouns: readonly string[]
  // The words that may stand in front of those nouns.
  words: readonly string[]
  // What belongs here, written for the answer reader.
  holds: string
}

const INSTRUMENTS = ['guitar', 'violin', 'piano', 'drum', 'banjo', 'ukulele', 'cello', 'flute'] as const
const CALM = ['quiet', 'sunny', 'morning', 'little', 'peaceful'] as const

export const KINDS: readonly Kind[] = [
  {
    id: 'workshop', family: 'make', nouns: ['workshop'],
    words: [...INSTRUMENTS, 'instrument', 'wood', 'furniture', 'chair', 'canoe', 'kayak', 'toy', 'puppet', 'kite', 'clock', 'lantern', 'candle', 'soap', 'metal', 'copper', 'repair', 'model', 'train', 'jewelry'],
    holds: 'building or repairing things by hand: wood, metal, instruments, furniture',
  },
  {
    id: 'studio', family: 'make', nouns: ['studio'],
    words: ['pottery', 'clay', 'paint', 'watercolor', 'sketch', 'mural', 'photo', 'film', 'print', 'poster', 'paper', 'mosaic', 'glass', 'comic', 'color', 'jewelry', ...CALM],
    holds: 'painting, drawing, clay, photography, film, design',
  },
  {
    id: 'sewing-room', family: 'make', nouns: ['sewing room'],
    words: ['quilt', 'wool', 'yarn', 'knitting', 'weaving', 'denim', 'costume', ...CALM],
    holds: 'sewing, knitting, weaving, quilting, clothes',
  },
  {
    id: 'tinker-shed', family: 'make', nouns: ['tinker shed'],
    words: ['robot', 'radio', 'rocket', 'code', 'game', 'puzzle', 'invention', 'clock', 'model', 'little'],
    holds: 'software, gadgets, robots, inventions, experiments, starting a project',
  },
  {
    id: 'bike-shed', family: 'make', nouns: ['bike shed'],
    words: ['repair', 'mountain', 'little', 'sunny', 'morning'],
    holds: 'riding or fixing bikes, motorcycles, cars',
  },
  {
    id: 'bakery', family: 'feed', nouns: ['bakery'],
    words: ['bread', 'sourdough', 'cake', 'pie', 'cookie', 'pastry', 'donut', 'bagel', 'muffin', 'chocolate', 'sunny', 'morning', 'little'],
    holds: 'baking of any kind',
  },
  {
    id: 'long-table', family: 'feed', nouns: ['kitchen', 'long table'],
    words: ['pancake', 'waffle', 'pizza', 'pasta', 'curry', 'noodle', 'dumpling', 'taco', 'breakfast', 'brunch', 'supper', 'picnic', 'barbecue', 'cheese', 'jam', 'spice', 'family', 'neighborhood', 'sunny', 'little'],
    holds: 'cooking, breakfast, feeding family or friends',
  },
  {
    id: 'tea-house', family: 'feed', nouns: ['tea house', 'coffee house'],
    words: ['story', 'poetry', 'chess', 'jazz', 'garden', 'neighborhood', 'cozy', ...CALM],
    holds: 'coffee, tea, a slow morning with a drink, talking with a friend',
  },
  {
    id: 'garden', family: 'grow', nouns: ['garden'],
    words: ['flower', 'rose', 'tulip', 'sunflower', 'lavender', 'herb', 'vegetable', 'tomato', 'pumpkin', 'berry', 'butterfly', 'moss', 'family', 'neighborhood', ...CALM],
    holds: 'gardening, flowers, vegetables',
  },
  {
    id: 'greenhouse', family: 'grow', nouns: ['greenhouse'],
    words: ['orchid', 'fern', 'cactus', 'tomato', 'lemon', 'herb', 'flower', 'seed', ...CALM],
    holds: 'seedlings, house plants, growing through winter',
  },
  {
    id: 'orchard', family: 'grow', nouns: ['orchard'],
    words: ['apple', 'cherry', 'peach', 'lemon', 'olive', 'fig', 'honey', 'family', ...CALM],
    holds: 'trees, fruit, bees, land',
  },
  {
    id: 'barn', family: 'grow', nouns: ['barn'],
    words: ['horse', 'pony', 'goat', 'sheep', 'chicken', 'duck', 'dog', 'cat', 'rabbit', 'owl', 'family', ...CALM],
    holds: 'horses, dogs, chickens, caring for animals',
  },
  {
    id: 'library', family: 'learn', nouns: ['library', 'reading room'],
    words: ['story', 'poetry', 'novel', 'comic', 'map', 'history', 'science', 'nature', 'language', 'cozy', ...CALM],
    holds: 'reading, writing, languages, study',
  },
  {
    id: 'schoolhouse', family: 'learn', nouns: ['schoolhouse'],
    words: ['music', 'art', 'cooking', 'science', 'nature', 'language', 'history', 'story', 'math', 'chess', 'neighborhood', 'sunny', 'little'],
    holds: 'teaching, mentoring, helping people, volunteering',
  },
  {
    id: 'observatory', family: 'learn', nouns: ['observatory'],
    words: ['star', 'moon', 'comet', 'planet', 'cloud', 'weather', 'bird', 'ocean', 'nature', 'hilltop', 'quiet', 'little'],
    holds: 'stars, science, wondering, watching birds or weather',
  },
  {
    id: 'music-room', family: 'gather', nouns: ['music room'],
    words: [...INSTRUMENTS, 'jazz', 'folk', 'choir', 'opera', 'vinyl', 'family', 'sunny', 'morning', 'little'],
    holds: 'playing, singing or listening to music',
  },
  {
    id: 'stage', family: 'gather', nouns: ['stage'],
    words: ['poetry', 'story', 'comedy', 'magic', 'puppet', 'theater', 'jazz', 'folk', 'opera', 'neighborhood', 'little'],
    holds: 'theater, comedy, poetry, performing, telling stories',
  },
  {
    id: 'dance-hall', family: 'gather', nouns: ['dance hall'],
    words: ['salsa', 'swing', 'tango', 'folk', 'jazz', 'family', 'neighborhood', 'sunny', 'little'],
    holds: 'dancing, parties, celebrating, seeing friends',
  },
  {
    id: 'playground', family: 'play', nouns: ['playground'],
    words: ['soccer', 'tennis', 'basketball', 'baseball', 'skate', 'kite', 'snow', 'family', 'neighborhood', 'sunny', 'morning', 'little'],
    holds: 'playing with children, games, sports',
  },
  {
    id: 'boat-dock', family: 'play', nouns: ['boat dock'],
    words: ['swimming', 'surf', 'sailing', 'fishing', 'rowing', 'canoe', 'kayak', 'lake', 'river', 'island', 'ocean', 'family', ...CALM],
    holds: 'swimming, surfing, sailing, fishing, the beach',
  },
  {
    id: 'trailhead', family: 'play', nouns: ['trailhead'],
    words: ['mountain', 'forest', 'river', 'lake', 'beach', 'desert', 'meadow', 'canyon', 'waterfall', 'hilltop', 'hiking', 'running', 'climbing', 'camping', 'skiing', 'snow', 'sunrise', 'sunset', ...CALM],
    holds: 'walking, hiking, running, climbing, camping, travel',
  },
  {
    id: 'river-bench', family: 'rest', nouns: ['river bench'],
    words: ['sunrise', 'sunset', 'breezy', ...CALM],
    holds: 'sitting still, thinking, praying, meditating, remembering someone, doing nothing outside',
  },
  {
    id: 'hammock', family: 'rest', nouns: ['hammock'],
    words: ['breezy', 'dreamy', 'beach', 'garden', 'meadow', 'treetop', 'sunset', ...CALM],
    holds: 'napping, lying in the sun, resting, yoga, a massage',
  },
  {
    id: 'sleepy-house', family: 'rest', nouns: ['sleepy house'],
    words: ['cozy', 'dreamy', 'rainy', 'quiet', 'morning', 'little'],
    holds: 'sleeping in, staying in bed, staying home, chores at home',
  },
]

export const COTTAGE: Kind = {
  id: 'cottage',
  family: 'rest',
  nouns: ['cottage'],
  words: [],
  holds: 'anything that fits no other kind',
}

// Every word above, once, for the reader's answer shape.
export const WORDS: readonly string[] = [...new Set(KINDS.flatMap((k) => k.words))]

const BY_ID: ReadonlyMap<string, Kind> = new Map([...KINDS, COTTAGE].map((k) => [k.id, k]))

export function kindById(id: string): Kind | undefined {
  return BY_ID.get(id)
}

export function isKindId(id: string): boolean {
  return BY_ID.has(id)
}
