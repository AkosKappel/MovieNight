import { imageUrl } from './image'

/** Title, description and preview image of a page. */
export function pageHead(
  title: string,
  { text, image }: { text?: string | null; image?: string | null } = {},
) {
  return {
    meta: [
      { title: `${title} | Movie Night` },
      { property: 'og:title', content: title },
      ...(text ? [{ name: 'description', content: text }] : []),
      ...(image
        ? [{ property: 'og:image', content: imageUrl(image, 'w780') }]
        : []),
    ],
  }
}

export const withYear = (title: { title: string; year: number | null }) =>
  title.year ? `${title.title} (${title.year})` : title.title
