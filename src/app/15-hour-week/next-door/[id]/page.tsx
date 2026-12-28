// What a friend sees: the sender's place, an open lot beside it and the same
// question. An unknown or removed id is the same page without a neighbor.
import type { Metadata } from 'next'
import { cache } from 'react'
import TownPage from '@/components/town/TownPage'
import { PLACE_ID, cardPicture } from '@/lib/town/contract'
import { withArticle } from '@/lib/town/label'
import { placeById } from '@/lib/town/server'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ id: string }> }

const neighborFor = cache(async (id: string) => {
  if (!PLACE_ID.test(id)) return null
  try {
    return await placeById(id)
  } catch {
    return null
  }
})

const SAVED = 'I saved you the place next door'

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const neighbor = await neighborFor((await params).id)
  const title = neighbor ? `${SAVED} to ${withArticle(neighbor.label)}` : SAVED
  const description = "It's Friday morning, and everything you need is covered. What do you do first?"
  const image = neighbor ? cardPicture(neighbor.kind) : '/opengraph-image'
  return {
    title: { absolute: title },
    description,
    robots: { index: false, follow: false },
    openGraph: {
      type: 'website',
      siteName: 'Infinite Game OS',
      locale: 'en_US',
      title,
      description,
      images: [{ url: image, width: 1200, height: 630 }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [{ url: image, width: 1200, height: 630 }] },
  }
}

export default async function NextDoorPage({ params }: Props) {
  const { id } = await params
  return <TownPage neighbor={await neighborFor(id)} cardId={PLACE_ID.test(id) ? id : undefined} />
}
