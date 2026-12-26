import { z } from 'zod'

import type { Kind } from '@/lib/browse'

export const DAY = 24 * 60 * 60
export const HOUR = 60 * 60

/** Becomes an address with a `{size}` to fill in, see src/lib/image.ts. */
export const image = z
  .string()
  .nullish()
  .transform((path) =>
    path ? `https://image.tmdb.org/t/p/{size}${path}` : null,
  )

export const genre = z.object({ id: z.number(), name: z.string() })

/** An entry of any TMDB list. Films have a title and a release date, shows a name and a first air date. */
export const listed = z.object({
  id: z.number(),
  media_type: z.string().optional(),
  title: z.string().optional(),
  name: z.string().optional(),
  overview: z.string().nullish(),
  poster_path: image,
  release_date: z.string().nullish(),
  first_air_date: z.string().nullish(),
  vote_average: z.number().optional(),
  vote_count: z.number().optional(),
})

export interface ListedTitle {
  kind: Kind
  id: number
  title: string
  year: number | null
  rating: number | null
  poster: string | null
}

export function toListed(
  kind: Kind,
  entry: z.output<typeof listed>,
): ListedTitle {
  return {
    kind,
    id: entry.id,
    title: entry.title ?? entry.name ?? 'Untitled',
    year: yearOf(entry.release_date || entry.first_air_date),
    rating: entry.vote_average || null,
    poster: entry.poster_path,
  }
}

export const kindOf = (mediaType: string | undefined): Kind | null =>
  mediaType === 'movie' ? 'film' : mediaType === 'tv' ? 'tv' : null

export function yearOf(date: string | null | undefined) {
  return date ? Number(date.slice(0, 4)) : null
}

export const videos = z.object({
  results: z.array(
    z.object({
      key: z.string(),
      name: z.string(),
      site: z.string(),
      type: z.string(),
      official: z.boolean(),
    }),
  ),
})

export function pickTrailer({
  results,
}: z.output<typeof videos>): string | null {
  const trailers = results.filter(
    (video) => video.site === 'YouTube' && video.type === 'Trailer',
  )
  return (trailers.find((video) => video.official) ?? trailers[0])?.key ?? null
}

export const provider = z.object({
  provider_id: z.number(),
  provider_name: z.string(),
  logo_path: image,
  display_priority: z.number(),
})
export interface Service {
  id: number
  name: string
  logo: string | null
}
export const toService = (entry: z.output<typeof provider>): Service => ({
  id: entry.provider_id,
  name: entry.provider_name,
  logo: entry.logo_path,
})

export const watchProviders = z.object({
  results: z.record(
    z.string(),
    z.object({
      link: z.string(),
      flatrate: z.array(provider).optional(),
      free: z.array(provider).optional(),
      ads: z.array(provider).optional(),
      rent: z.array(provider).optional(),
      buy: z.array(provider).optional(),
    }),
  ),
})

export function availabilityIn(
  region: string,
  { results }: z.output<typeof watchProviders>,
) {
  const country = results[region]
  if (!country) return null

  const list = (...groups: (z.output<typeof provider>[] | undefined)[]) =>
    [
      ...new Map(
        groups
          .flatMap((group) => group ?? [])
          .map((entry) => [entry.provider_id, entry]),
      ).values(),
    ]
      .sort((a, b) => a.display_priority - b.display_priority)
      .map(toService)

  return {
    link: country.link,
    stream: list(country.flatrate, country.free, country.ads),
    rent: list(country.rent),
    buy: list(country.buy),
  }
}

export interface Credit {
  id: number
  name: string
  role: string | null
  photo: string | null
}

/** One entry per person with all their jobs, in the order given. */
export function mergeJobs(
  crew: { id: number; name: string; job: string; photo: string | null }[],
): Credit[] {
  const people = new Map<number, Credit & { jobs: Set<string> }>()
  for (const { id, name, job, photo } of crew) {
    const person = people.get(id)
    if (person) person.jobs.add(job)
    else {
      people.set(id, { id, name, photo, role: null, jobs: new Set([job]) })
    }
  }
  return [...people.values()].map(({ jobs, ...person }) => ({
    ...person,
    role: [...jobs].join(', '),
  }))
}
