import { z } from 'zod'

import { requestTmdb, type Session } from './client'
import { DAY, provider, toService } from './shared'

/** Shops, which rent and sell but do not stream. */
const SHOPS = new Set([2, 3, 7, 10, 192])
/** A service sold inside another one appears under its own name already. */
const RESOLD = /channel$|^JustWatch/i
/** TMDB's order puts large services far down in small countries. */
const WELL_KNOWN = [
  8, 9, 119, 337, 1899, 350, 1773, 15, 2303, 386, 283, 627, 11,
]

const rank = (id: number) => {
  const place = WELL_KNOWN.indexOf(id)
  return place < 0 ? WELL_KNOWN.length : place
}

/** Streaming services of a region, well-known ones first. */
export async function fetchServices(region: string, session: Session) {
  const answers = await Promise.all(
    ['movie', 'tv'].map((kind) =>
      requestTmdb({
        path: `/watch/providers/${kind}`,
        params: { watch_region: region },
        schema: z.object({
          results: z.array(
            provider.extend({
              display_priorities: z.record(z.string(), z.number()),
            }),
          ),
        }),
        cacheSeconds: 7 * DAY,
        session,
      }),
    ),
  )
  const all = answers.flatMap(({ results }) => results)
  const priority = (entry: (typeof all)[number]) =>
    entry.display_priorities[region] ?? entry.display_priority
  return [...new Map(all.map((entry) => [entry.provider_id, entry])).values()]
    .filter(
      (entry) =>
        !SHOPS.has(entry.provider_id) && !RESOLD.test(entry.provider_name),
    )
    .sort(
      (a, b) =>
        rank(a.provider_id) - rank(b.provider_id) || priority(a) - priority(b),
    )
    .map(toService)
}

/** Codes of the regions TMDB has availability for. */
export async function fetchRegions(session: Session) {
  const { results } = await requestTmdb({
    path: '/watch/providers/regions',
    schema: z.object({
      results: z.array(z.object({ iso_3166_1: z.string() })),
    }),
    cacheSeconds: 7 * DAY,
    session,
  })
  return results.map((region) => region.iso_3166_1)
}
