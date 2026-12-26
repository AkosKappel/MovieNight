import { z } from 'zod'

import { requestTmdb } from './client'

/** Becomes an address with a `{size}` to fill in, see src/lib/image.ts. */
const image = z
  .string()
  .nullable()
  .transform((path) => path && `https://image.tmdb.org/t/p/{size}${path}`)

const listedFilm = z.object({
  id: z.number(),
  title: z.string(),
  overview: z.string().nullable(),
  poster_path: image,
  release_date: z.string().optional(),
  vote_average: z.number(),
})

const provider = z.object({
  provider_id: z.number(),
  provider_name: z.string(),
  logo_path: image,
  display_priority: z.number(),
})

const filmResponse = z.object({
  id: z.number(),
  title: z.string(),
  tagline: z.string().nullable(),
  overview: z.string().nullable(),
  release_date: z.string(),
  runtime: z.number().nullable(),
  poster_path: image,
  backdrop_path: image,
  vote_average: z.number(),
  vote_count: z.number(),
  genres: z.array(z.object({ id: z.number(), name: z.string() })),
  belongs_to_collection: z
    .object({ id: z.number(), name: z.string() })
    .nullable(),
  credits: z.object({
    cast: z.array(
      z.object({
        id: z.number(),
        name: z.string(),
        character: z.string(),
        profile_path: image,
        order: z.number(),
      }),
    ),
    crew: z.array(
      z.object({ id: z.number(), name: z.string(), job: z.string() }),
    ),
  }),
  videos: z.object({
    results: z.array(
      z.object({
        key: z.string(),
        site: z.string(),
        type: z.string(),
        official: z.boolean(),
      }),
    ),
  }),
  release_dates: z.object({
    results: z.array(
      z.object({
        iso_3166_1: z.string(),
        release_dates: z.array(z.object({ certification: z.string() })),
      }),
    ),
  }),
  'watch/providers': z.object({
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
  }),
  recommendations: z.object({ results: z.array(listedFilm) }),
})

const CAST_SHOWN = 20
const SIMILAR_SHOWN = 12
const CREW_JOBS = [
  'Director',
  'Screenplay',
  'Writer',
  'Original Music Composer',
]

export type Film = Awaited<ReturnType<typeof fetchFilm>>

/** Everything the film page shows, in one TMDB request. */
export async function fetchFilm(id: number, region: string, token: string) {
  const film = await requestTmdb({
    path: `/movie/${id}`,
    params: {
      append_to_response:
        'credits,videos,release_dates,watch/providers,recommendations',
    },
    schema: filmResponse,
    cacheSeconds: 24 * 60 * 60,
    token,
  })

  return {
    id: film.id,
    title: film.title,
    tagline: film.tagline || null,
    overview: film.overview || null,
    year: yearOf(film.release_date),
    // TMDB uses 0 for an unknown length and for a film nobody has rated.
    runtime: film.runtime || null,
    rating: film.vote_count > 0 ? film.vote_average : null,
    votes: film.vote_count,
    certification: certificationIn(region, film.release_dates.results),
    genres: film.genres.map((genre) => genre.name),
    poster: film.poster_path,
    backdrop: film.backdrop_path,
    trailerKey: pickTrailer(film.videos.results),
    cast: film.credits.cast
      .toSorted((a, b) => a.order - b.order)
      .slice(0, CAST_SHOWN)
      .map((person) => ({
        id: person.id,
        name: person.name,
        character: person.character || null,
        photo: person.profile_path,
      })),
    crew: groupCrew(film.credits.crew),
    availability: availabilityIn(region, film['watch/providers'].results),
    collection: film.belongs_to_collection,
    similar: film.recommendations.results
      .slice(0, SIMILAR_SHOWN)
      .map(toListedFilm),
  }
}

export type ListedFilm = ReturnType<typeof toListedFilm>

function toListedFilm(film: z.output<typeof listedFilm>) {
  return {
    id: film.id,
    title: film.title,
    overview: film.overview || null,
    year: yearOf(film.release_date),
    rating: film.vote_average || null,
    poster: film.poster_path,
  }
}

/** Films people look at most this week. */
export async function fetchTrending(token: string) {
  const { results } = await requestTmdb({
    path: '/trending/movie/week',
    schema: z.object({ results: z.array(listedFilm) }),
    cacheSeconds: 6 * 60 * 60,
    token,
  })
  return results.map(toListedFilm)
}

type FilmResponse = z.output<typeof filmResponse>

function yearOf(date: string | undefined) {
  return date ? Number(date.slice(0, 4)) : null
}

function certificationIn(
  region: string,
  results: FilmResponse['release_dates']['results'],
) {
  return (
    results
      .find((country) => country.iso_3166_1 === region)
      ?.release_dates.find((release) => release.certification)?.certification ??
    null
  )
}

function pickTrailer(videos: FilmResponse['videos']['results']): string | null {
  const trailers = videos.filter(
    (video) => video.site === 'YouTube' && video.type === 'Trailer',
  )
  return (trailers.find((video) => video.official) ?? trailers[0])?.key ?? null
}

/** One entry per person, in the order of CREW_JOBS, with all their jobs. */
function groupCrew(crew: FilmResponse['credits']['crew']) {
  const people = new Map<number, { id: number; name: string; jobs: string[] }>()
  for (const job of CREW_JOBS) {
    for (const member of crew) {
      if (member.job !== job) continue
      const person = people.get(member.id)
      if (!person) {
        people.set(member.id, { id: member.id, name: member.name, jobs: [job] })
      } else if (!person.jobs.includes(job)) {
        person.jobs.push(job)
      }
    }
  }
  return [...people.values()]
}

function availabilityIn(
  region: string,
  results: FilmResponse['watch/providers']['results'],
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
      .map((entry) => ({
        id: entry.provider_id,
        name: entry.provider_name,
        logo: entry.logo_path,
      }))

  return {
    link: country.link,
    stream: list(country.flatrate, country.free, country.ads),
    rent: list(country.rent),
    buy: list(country.buy),
  }
}
