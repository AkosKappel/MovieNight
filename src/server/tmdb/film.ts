import { z } from 'zod'

import { requestTmdb, type Session } from './client'
import {
  appendFor,
  availabilityIn,
  DAY,
  genre,
  image,
  jobName,
  listed,
  mergeJobs,
  pickTrailer,
  readable,
  textsOf,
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
        release_dates: z.array(z.object({ certification: z.string() })),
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
        'credits,videos,release_dates,watch/providers,recommendations',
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

  return {
    kind: 'film' as const,
    id: film.id,
    ...textsOf(film.title, film, film.translations),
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

const collectionResponse = z.object({
  id: z.number(),
  name: z.string(),
  overview: z.string().nullish(),
  poster_path: image,
  parts: z.array(listed),
})

/** A film series in order of release, films without a date last. */
export async function fetchCollection(id: number, session: Session) {
  const collection = await requestTmdb({
    path: `/collection/${id}`,
    schema: collectionResponse,
    cacheSeconds: 7 * DAY,
    session,
  })
  return {
    id: collection.id,
    name: collection.name,
    overview: collection.overview || null,
    poster: collection.poster_path,
    films: collection.parts
      .toSorted((a, b) =>
        (a.release_date || '9999').localeCompare(b.release_date || '9999'),
      )
      .map((part) => ({
        ...toListed('film', part),
        overview: part.overview || null,
      })),
  }
}
