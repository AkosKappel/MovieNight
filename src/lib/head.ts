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
  /** Description for search engines, in the terms of schema.org. */
  data?: Record<string, unknown>
}

/** What browsers, search engines and link previews show of a page. */
export function pageHead(
  title: string,
  { path, text, image, data }: PageOptions = {},
) {
  const summary = text && shorten(text)
  return {
    meta: [
      { title: `${title} | Movie Night` },
      { property: 'og:title', content: title },
      ...(summary
        ? [
            { name: 'description', content: summary },
            { property: 'og:description', content: summary },
          ]
        : []),
      ...(image
        ? [
            { property: 'og:image', content: imageUrl(image, 'w1280') },
            { name: 'twitter:card', content: 'summary_large_image' },
          ]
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
function shorten(text: string) {
  if (text.length <= SUMMARY_LENGTH) return text
  const cut = text.slice(0, SUMMARY_LENGTH)
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`
}

export const withYear = (title: { title: string; year: number | null }) =>
  title.year ? `${title.title} (${title.year})` : title.title

/** Of a page below a title, such as its credits. */
export const subpageHead = (
  title:
    | { kind: Kind; id: number; title: string; year: number | null }
    | undefined,
  heading: string,
  name: string,
) =>
  title
    ? pageHead(`${withYear(title)}: ${heading}`, {
        path: `${titlePath(title)}/${name}`,
      })
    : {}
