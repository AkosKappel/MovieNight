import { z } from 'zod'

import { requestTmdb, TmdbError } from './client'
import { CAST_SHOWN, SIMILAR_SHOWN } from './film'
import {
  availabilityIn,
  DAY,
  genre,
  image,
  listed,
  mergeJobs,
  pickTrailer,
  toListed,
  videos,
  watchProviders,
  yearOf,
} from './shared'

export const showCredits = z.object({
  cast: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      profile_path: image,
      order: z.number(),
      total_episode_count: z.number(),
      roles: z.array(z.object({ character: z.string().nullish() })),
    }),
  ),
  crew: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      profile_path: image,
      department: z.string(),
      jobs: z.array(z.object({ job: z.string() })),
    }),
  ),
})

const season = z.object({
  id: z.number(),
  name: z.string(),
  season_number: z.number(),
  episode_count: z.number(),
  air_date: z.string().nullish(),
  poster_path: image,
})

const showResponse = z.object({
  id: z.number(),
  name: z.string(),
  overview: z.string().nullable(),
  first_air_date: z.string().nullish(),
  last_air_date: z.string().nullish(),
  in_production: z.boolean(),
  episode_run_time: z.array(z.number()),
  number_of_episodes: z.number().nullable(),
  last_episode_to_air: z.object({ runtime: z.number().nullish() }).nullable(),
  next_episode_to_air: z
    .object({
      name: z.string(),
      air_date: z.string(),
      season_number: z.number(),
      episode_number: z.number(),
    })
    .nullable(),
  poster_path: image,
  backdrop_path: image,
  vote_average: z.number(),
  vote_count: z.number(),
  genres: z.array(genre),
  created_by: z.array(
    z.object({ id: z.number(), name: z.string(), profile_path: image }),
  ),
  seasons: z.array(season),
  aggregate_credits: showCredits,
  videos,
  content_ratings: z.object({
    results: z.array(z.object({ iso_3166_1: z.string(), rating: z.string() })),
  }),
  'watch/providers': watchProviders,
  recommendations: z.object({ results: z.array(listed) }),
})

export type Show = Awaited<ReturnType<typeof fetchShow>>

/** Everything the page of a TV show shows, in one TMDB request. */
export async function fetchShow(id: number, region: string, token: string) {
  const show = await requestTmdb({
    path: `/tv/${id}`,
    params: {
      append_to_response:
        'aggregate_credits,videos,content_ratings,watch/providers,recommendations',
    },
    schema: showResponse,
    cacheSeconds: DAY,
    token,
  })
  const next = show.next_episode_to_air

  return {
    kind: 'tv' as const,
    id: show.id,
    title: show.name,
    overview: show.overview || null,
    year: yearOf(show.first_air_date),
    /** Null while the show is still being made. */
    endYear: show.in_production ? null : yearOf(show.last_air_date),
    inProduction: show.in_production,
    /** The length of one episode. */
    runtime:
      show.episode_run_time[0] || show.last_episode_to_air?.runtime || null,
    episodes: show.number_of_episodes || null,
    nextEpisode: next && {
      name: next.name,
      date: next.air_date,
      season: next.season_number,
      number: next.episode_number,
    },
    rating: show.vote_count > 0 ? show.vote_average : null,
    votes: show.vote_count,
    certification:
      show.content_ratings.results.find((entry) => entry.iso_3166_1 === region)
        ?.rating || null,
    genres: show.genres,
    poster: show.poster_path,
    backdrop: show.backdrop_path,
    trailerKey: pickTrailer(show.videos),
    cast: show.aggregate_credits.cast
      .toSorted((a, b) => a.order - b.order)
      .slice(0, CAST_SHOWN)
      .map(toShowCredit),
    crew: mergeJobs(
      show.created_by.map(({ id, name, profile_path }) => ({
        id,
        name,
        job: 'Created by',
        photo: profile_path,
      })),
    ),
    availability: availabilityIn(region, show['watch/providers']),
    seasons: show.seasons.map(toSeason),
    similar: show.recommendations.results
      .slice(0, SIMILAR_SHOWN)
      .map((entry) => toListed('tv', entry)),
  }
}

export function toShowCredit(
  person: z.output<typeof showCredits>['cast'][number],
) {
  const characters = person.roles.flatMap(({ character }) => character || [])
  return {
    id: person.id,
    name: person.name,
    role: [...new Set(characters)].slice(0, 3).join(', ') || null,
    photo: person.profile_path,
  }
}

function toSeason(entry: z.output<typeof season>) {
  return {
    number: entry.season_number,
    name: entry.name,
    episodes: entry.episode_count,
    year: yearOf(entry.air_date),
    poster: entry.poster_path,
  }
}

const seasonDetails = z.object({
  overview: z.string().nullish(),
  episodes: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      overview: z.string().nullish(),
      air_date: z.string().nullish(),
      episode_number: z.number(),
      runtime: z.number().nullish(),
      vote_average: z.number(),
      vote_count: z.number(),
      still_path: image,
    }),
  ),
})

export type Season = Awaited<ReturnType<typeof fetchSeason>>

/** A season with its episodes, and enough of the show for the page around it. */
export async function fetchSeason(id: number, number: number, token: string) {
  const key = `season/${number}`
  const show = await requestTmdb({
    path: `/tv/${id}`,
    params: { append_to_response: key },
    schema: z
      .looseObject({
        id: z.number(),
        name: z.string(),
        poster_path: image,
        seasons: z.array(season),
      })
      // TMDB leaves a season out when it does not exist.
      .transform((answer) => ({
        ...answer,
        details: seasonDetails.optional().parse(answer[key]),
      })),
    cacheSeconds: DAY,
    token,
  })
  const { details } = show
  const summary = show.seasons.find((entry) => entry.season_number === number)
  if (!details || !summary) {
    throw new TmdbError('not_found', `Show ${id} has no season ${number}`)
  }

  return {
    ...toSeason(summary),
    poster: summary.poster_path ?? show.poster_path,
    overview: details.overview || null,
    show: {
      id: show.id,
      title: show.name,
      seasons: show.seasons.map(toSeason),
    },
    episodes: details.episodes.map((episode) => ({
      id: episode.id,
      number: episode.episode_number,
      name: episode.name,
      overview: episode.overview || null,
      date: episode.air_date || null,
      runtime: episode.runtime || null,
      rating: episode.vote_count > 0 ? episode.vote_average : null,
      still: episode.still_path,
    })),
  }
}
