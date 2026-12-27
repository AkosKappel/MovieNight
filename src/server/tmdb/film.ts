import { z } from 'zod'

import type { Kind } from '@/lib/browse'
import { requestTmdb, type Session, TmdbError } from './client'
import {
  appendFor,
  availabilityIn,
  DAY,
  details,
  genre,
  image,
  jobName,
  type ListedTitle,
  listed,
  mergeJobs,
  pickTrailer,
  readable,
  textsOf,
  toDetails,
  toListed,
  translations,
  videoLanguages,
  videos,
  watchProviders,
  yearOf,
} from './shared'

export const filmCredits = z.object({
  cast: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      character: z.string().nullish(),
      profile_path: image,
      order: z.number(),
    }),
  ),
  crew: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      job: z.string(),
      department: z.string(),
      profile_path: image,
    }),
  ),
})

export const results = z.object({ results: z.array(listed) })

const filmResponse = z.object({
  id: z.number(),
  title: z.string(),
  original_title: z.string(),
  budget: z.number(),
  revenue: z.number(),
  ...details,
  keywords: z.object({ keywords: z.array(genre) }),
  overview: z.string().nullable(),
  release_date: z.string().nullish(),
  runtime: z.number().nullable(),
  poster_path: image,
  backdrop_path: image,
  vote_average: z.number(),
  vote_count: z.number(),
  genres: z.array(genre),
  belongs_to_collection: z
    .object({ id: z.number(), name: z.string() })
    .nullable(),
  credits: filmCredits,
  videos,
  release_dates: z.object({
    results: z.array(
      z.object({
        iso_3166_1: z.string(),
        release_dates: z.array(
          z.object({
            certification: z.string(),
            type: z.number(),
            release_date: z.string(),
          }),
        ),
      }),
    ),
  }),
  'watch/providers': watchProviders,
  recommendations: results,
  translations: translations.optional(),
})

export const CAST_SHOWN = 20
export const SIMILAR_SHOWN = 10
/** The jobs named on the title page. */
const KEY_JOBS = ['Director', 'Screenplay', 'Writer', 'Original Music Composer']

export type Film = Awaited<ReturnType<typeof fetchFilm>>

/** Everything the film page shows, in one TMDB request. */
export async function fetchFilm(id: number, region: string, session: Session) {
  const film = await requestTmdb({
    path: `/movie/${id}`,
    params: {
      append_to_response: appendFor(
        session,
        'credits,videos,release_dates,watch/providers,recommendations,keywords,external_ids',
      ),
      ...videoLanguages(session),
    },
    schema: filmResponse,
    cacheSeconds: DAY,
    session,
  })

  const similar = await readable(
    film.recommendations.results.slice(0, SIMILAR_SHOWN),
    session,
    (english) => fetchRecommendations(`/movie/${id}`, english),
  )

  const texts = textsOf(film.title, film, film.translations)

  return {
    kind: 'film' as const,
    id: film.id,
    ...texts,
    details: toDetails(
      film,
      texts.title,
      film.original_title,
      film.keywords.keywords,
    ),
    // TMDB uses 0 for unknown sums as well.
    budget: film.budget || null,
    revenue: film.revenue || null,
    releases: releasesIn(region, film.release_dates.results),
    released: film.release_date || null,
    year: yearOf(film.release_date),
    // TMDB uses 0 for an unknown length and for a film nobody has rated.
    runtime: film.runtime || null,
    rating: film.vote_count > 0 ? film.vote_average : null,
    votes: film.vote_count,
    certification: certificationIn(region, film.release_dates.results),
    genres: film.genres,
    poster: film.poster_path,
    backdrop: film.backdrop_path,
    trailerKey: pickTrailer(film.videos, session),
    cast: film.credits.cast
      .toSorted((a, b) => a.order - b.order)
      .slice(0, CAST_SHOWN)
      .map(toCastCredit),
    directors: film.credits.crew
      .filter(({ job }) => job === 'Director')
      .map(({ name }) => name),
    crew: mergeJobs(
      KEY_JOBS.flatMap((job) =>
        film.credits.crew
          .filter((member) => member.job === job)
          .map(({ id, name, profile_path }) => ({
            id,
            name,
            job: jobName(job),
            photo: profile_path,
          })),
      ),
    ),
    availability: availabilityIn(region, film['watch/providers']),
    collection: film.belongs_to_collection,
    similar: similar.map((entry) => toListed('film', entry)),
  }
}

export async function fetchRecommendations(path: string, session: Session) {
  const answer = await requestTmdb({
    path: `${path}/recommendations`,
    schema: results,
    cacheSeconds: DAY,
    session,
  })
  return answer.results
}

/** What TMDB recommends after a title; nothing for one it no longer has. */
export async function fetchNext(
  kind: Kind,
  id: number,
  session: Session,
): Promise<ListedTitle[]> {
  const load = (session: Session) =>
    fetchRecommendations(`/${kind === 'film' ? 'movie' : 'tv'}/${id}`, session)
  try {
    const entries = await readable(await load(session), session, load)
    return entries.map((entry) => toListed(kind, entry))
  } catch (error) {
    if (error instanceof TmdbError && error.code === 'not_found') return []
    throw error
  }
}

export function toCastCredit(
  person: z.output<typeof filmCredits>['cast'][number],
) {
  return {
    id: person.id,
    name: person.name,
    role: person.character || null,
    photo: person.profile_path,
  }
}

const releaseTypes = {
  2: 'cinema',
  3: 'cinema',
  4: 'digital',
  5: 'physical',
  6: 'tv',
} as const
export type ReleaseType = (typeof releaseTypes)[keyof typeof releaseTypes]

/** The first date of each kind of release in a country. */
export function releasesIn(
  region: string,
  results: z.output<typeof filmResponse>['release_dates']['results'],
) {
  const releases = new Map<ReleaseType, string>()
  const dates =
    results.find((country) => country.iso_3166_1 === region)?.release_dates ??
    []
  for (const { type, release_date } of dates.toSorted((a, b) =>
    a.release_date.localeCompare(b.release_date),
  )) {
    const name = releaseTypes[type as keyof typeof releaseTypes]
    if (name && !releases.has(name)) {
      releases.set(name, release_date.slice(0, 10))
    }
  }
  return [...releases].map(([type, date]) => ({ type, date }))
}

function certificationIn(
  region: string,
  results: z.output<typeof filmResponse>['release_dates']['results'],
) {
  return (
    results
      .find((country) => country.iso_3166_1 === region)
      ?.release_dates.find((release) => release.certification)?.certification ??
    null
  )
}

/** The length of a film in minutes, for the series that TMDB lists without. */
export async function fetchRuntime(id: number, session: Session) {
  const film = await requestTmdb({
    path: `/movie/${id}`,
    schema: z.object({ runtime: z.number().nullish() }),
    cacheSeconds: 7 * DAY,
    session,
  })
  return film.runtime || null
}

const collectionResponse = z.object({
  id: z.number(),
  name: z.string(),
  overview: z.string().nullish(),
  poster_path: image,
  parts: z.array(listed),
})

/** A film series in order of release, films without a date last. */
export async function fetchCollection(id: number, session: Session) {
  const load = (session: Session) =>
    requestTmdb({
      path: `/collection/${id}`,
      schema: collectionResponse,
      cacheSeconds: 7 * DAY,
      session,
    })
  const collection = await load(session)
  const parts = await readable(
    collection.parts,
    session,
    async (english) => (await load(english)).parts,
  )
  return {
    id: collection.id,
    name: collection.name,
    overview: collection.overview || null,
    poster: collection.poster_path,
    films: parts
      .toSorted((a, b) =>
        (a.release_date || '9999').localeCompare(b.release_date || '9999'),
      )
      .map((part) => ({
        ...toListed('film', part),
        overview: part.overview || null,
      })),
  }
}
