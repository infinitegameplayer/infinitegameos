import type { Metadata } from 'next'
import TownPage from '@/components/town/TownPage'
import { FEED_TYPES } from '@/lib/metadata'
import { TOWN_PICTURE } from '@/lib/town/contract'

const title = 'The 15-Hour Week'
const description =
  'You work three short days and everything you need is covered. What do you do first? Answer in a sentence and watch it become a place in a shared town.'

const picture = {
  url: TOWN_PICTURE,
  width: 1200,
  height: 630,
  alt: 'A small town in a valley at sunrise. The words read: It’s Friday morning. What do you do first?',
}

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  openGraph: {
    type: 'website',
    siteName: 'Infinite Game OS',
    locale: 'en_US',
    title,
    description,
    url: 'https://www.infinitegameos.io/15-hour-week',
    images: [picture],
  },
  twitter: {
    card: 'summary_large_image',
    images: [picture],
    title,
    description,
  },
  alternates: {
    canonical: 'https://www.infinitegameos.io/15-hour-week',
    types: {
      ...FEED_TYPES,
      'text/markdown': 'https://www.infinitegameos.io/markdown/15-hour-week',
    },
  },
}

const webPageSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: title,
  description,
  url: 'https://www.infinitegameos.io/15-hour-week',
  isPartOf: { '@id': 'https://www.infinitegameos.io/#website' },
  author: { '@id': 'https://infinitegameos.io/#person' },
  publisher: { '@id': 'https://www.infinitegameos.io/#organization' },
}

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.infinitegameos.io' },
    { '@type': 'ListItem', position: 2, name: title, item: 'https://www.infinitegameos.io/15-hour-week' },
  ],
}

export default function FifteenHourWeekPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <TownPage />
    </>
  )
}
