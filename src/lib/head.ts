import { m } from '@/paraglide/messages.js'
import type { Kind } from './browse'
import { imageUrl } from './image'

export const SITE_URL = 'https://movienight.akoskappel.dev'

export const titlePath = ({ kind, id }: { kind: Kind; id: number }) =>
  `/${kind}/${id}`

interface PageOptions {
  /** The one address of this page. Without it, search engines leave the page out. */
  path?: string
  text?: string | null
  image?: string | null
  /** What link previews call it. */
  type?: 'video.movie' | 'video.tv_show'
  /** Description for search engines, in the terms of schema.org. */
  data?: Record<string, unknown>
}

/** What browsers, search engines and link previews show of a page. */
export function pageHead(
  title: string,
  { path, text, image, type, data }: PageOptions = {},
) {
  const summary = shorten(text || m.site_description())
  return {
    meta: [
      { title: `${title} | Movie Night` },
      { property: 'og:title', content: title },
      { name: 'description', content: summary },
      { property: 'og:description', content: summary },
      ...(type ? [{ property: 'og:type', content: type }] : []),
      ...(image
        ? [{ property: 'og:image', content: imageUrl(image, 'w1280') }]
        : []),
      path
        ? { property: 'og:url', content: SITE_URL + path }
        : { name: 'robots', content: 'noindex' },
    ],
    links: path ? [{ rel: 'canonical', href: SITE_URL + path }] : [],
    scripts: data
      ? [
          {
            type: 'application/ld+json',
            // A "<" in a title must not end the script.
            children: JSON.stringify({
              '@context': 'https://schema.org',
              url: path && SITE_URL + path,
              ...data,
            }).replaceAll('<', '\\u003c'),
          },
        ]
      : [],
  }
}

const SUMMARY_LENGTH = 180
function shorten(long: string) {
  const text = long.replace(/\s+/g, ' ').trim()
  if (text.length <= SUMMARY_LENGTH) return text
  const cut = text.slice(0, SUMMARY_LENGTH)
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`
}

export const withYear = (title: { title: string; year: number | null }) =>
  title.year ? `${title.title} (${title.year})` : title.title

const subpageTexts = {
  credits: m.credits_text,
  images: m.media_text,
  reviews: m.reviews_text,
  like: m.like_text,
}

/** Of a page below a title, such as its credits. */
export const subpageHead = (
  title:
    | {
        kind: Kind
        id: number
        title: string
        year: number | null
        reviews?: unknown[]
      }
    | undefined,
  heading: string,
  name: keyof typeof subpageTexts,
) =>
  title
    ? pageHead(`${withYear(title)}: ${heading}`, {
        // A page without a single review is not worth finding.
        path:
          title.reviews?.length === 0
            ? undefined
            : `${titlePath(title)}/${name}`,
        text: subpageTexts[name]({ title: withYear(title) }),
      })
    : {}
