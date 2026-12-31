import { createFileRoute } from '@tanstack/react-router'

import { genres } from '@/lib/browse'
import { SITE_URL, titlePath } from '@/lib/head'
import { getSource } from '@/server/source'

const PAGES = 5

/** The fixed pages, and the titles most likely to be searched for. */
async function sitemap() {
  const source = await getSource()
  const lists = await Promise.all(
    (['film', 'tv'] as const).flatMap((kind) =>
      ([undefined, 'top-rated'] as const).flatMap((list) =>
        Array.from({ length: PAGES }, (_, i) =>
          source
            .titles(kind, { list }, 'SK', i + 1)
            // The map stands without one of its lists.
            .catch(() => ({ titles: [] })),
        ),
      ),
    ),
  )
  const byGenre = (path: string, ids: object) =>
    Object.keys(ids).map((id) => `${path}?genre=${id}`)
  const paths = new Set([
    '/',
    '/films',
    '/films?list=trending',
    '/films?list=top-rated',
    '/films?list=in-cinemas',
    '/films?list=upcoming',
    ...byGenre('/films', genres.film),
    '/tv',
    '/tv?list=trending',
    '/tv?list=top-rated',
    '/tv?list=on-air',
    ...byGenre('/tv', genres.tv),
    '/people',
    '/tonight',
    '/room',
    '/marathon',
    '/compare',
    '/degrees',
    '/guess',
    '/credits',
    ...lists.flatMap(({ titles }) => titles.map(titlePath)),
  ])
  const urls = [...paths].map(
    (path) => `<url><loc>${SITE_URL}${path}</loc></url>`,
  )
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`,
    {
      headers: {
        'Content-Type': 'application/xml',
        'Cache-Control': 'public, max-age=86400',
      },
    },
  )
}

export const Route = createFileRoute('/sitemap.xml')({
  server: { handlers: { GET: sitemap } },
})
