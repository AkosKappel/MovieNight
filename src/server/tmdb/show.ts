import { z } from 'zod'

import { m } from '@/paraglide/messages.js'
import { requestTmdb, type Session, TmdbError } from './client'
import {
  CAST_SHOWN,
  fetchRecommendations,
  results,
  SIMILAR_SHOWN,
} from './film'
import {
  appendFor,
  availabilityIn,
  company,
  DAY,
  details,
  genre,
  image,
  jobName,
  mergeJobs,
  pickTrailer,
  picture,
  pictures,
  readable,
  textsOf,
  toCompany,
  toDetails,
  toListed,
  translations,
  videoLanguages,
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
  original_name: z.string(),
  ...details,
  networks: z.array(company),
  keywords: z.object({ results: z.array(genre) }),
  overview: z.string().nullable(),
  first_air_date: z.string().nullish(),
  last_air_date: z.string().nullish(),
  in_production: z.boolean(),
  episode_run_time: z.array(z.number()),
  number_of_episodes: z.number().nullable(),
  last_episode_to_air: z
    .object({
      runtime: z.number().nullish(),
      season_number: z.number(),
      episode_number: z.number(),
    })
    .nullable(),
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
  recommendations: results,
  translations: translations.optional(),
})

export type Show = Awaited<ReturnType<typeof fetchShow>>

/** Everything the page of a TV show shows, in one TMDB request. */
export async function fetchShow(id: number, region: string, session: Session) {
  const show = await requestTmdb({
    path: `/tv/${id}`,
    params: {
      append_to_response: appendFor(
        session,
        'aggregate_credits,videos,content_ratings,watch/providers,recommendations,keywords,external_ids',
      ),
      ...videoLanguages(session),
    },
    schema: showResponse,
    cacheSeconds: DAY,
    session,
  })
  const last = show.last_episode_to_air
  const next = show.next_episode_to_air
  const similar = await readable(
    show.recommendations.results.slice(0, SIMILAR_SHOWN),
    session,
    (english) => fetchRecommendations(`/tv/${id}`, english),
  )

  const texts = textsOf(show.name, show, show.translations)

  return {
    kind: 'tv' as const,
    id: show.id,
    ...texts,
    details: toDetails(
      show,
      texts.title,
      show.original_name,
      show.keywords.results,
    ),
    networks: show.networks.map(toCompany),
    year: yearOf(show.first_air_date),
    /** Null while the show is still being made. */
    endYear: show.in_production ? null : yearOf(show.last_air_date),
    inProduction: show.in_production,
    /** The length of one episode. */
    runtime: show.episode_run_time[0] || last?.runtime || null,
    episodes: show.number_of_episodes || null,
    lastAired: last && {
      season: last.season_number,
      number: last.episode_number,
    },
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
    trailerKey: pickTrailer(show.videos, session),
    cast: show.aggregate_credits.cast
      .toSorted((a, b) => a.order - b.order)
      .slice(0, CAST_SHOWN)
      .map(toShowCredit),
    crew: mergeJobs(
      show.created_by.map(({ id, name, profile_path }) => ({
        id,
        name,
        job: m.job_creator(),
        photo: profile_path,
      })),
    ),
    availability: availabilityIn(region, show['watch/providers']),
    seasons: show.seasons.map(toSeason),
    similar: similar.map((entry) => toListed('tv', entry)),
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
export async function fetchSeason(
  id: number,
  number: number,
  session: Session,
) {
  const answer = await requestSeason(id, number, session)
  const untranslated =
    session.locale !== 'en' &&
    answer.episodes.some((episode) => !episode.overview)
  if (!untranslated) return answer
  const english = await requestSeason(id, number, { ...session, locale: 'en' })
  return {
    ...answer,
    overview: answer.overview ?? english.overview,
    // Without a translation the name is only a number, such as "1. epizóda".
    episodes: answer.episodes.map((episode, i) =>
      episode.overview || !english.episodes[i]?.overview
        ? episode
        : {
            ...episode,
            name: english.episodes[i].name,
            overview: english.episodes[i].overview,
          },
    ),
  }
}

async function requestSeason(id: number, number: number, session: Session) {
  const key = `season/${number}`
  const show = await requestTmdb({
    path: `/tv/${id}`,
    params: { append_to_response: appendFor(session, key) },
    schema: z
      .looseObject({
        id: z.number(),
        name: z.string(),
        poster_path: image,
        first_air_date: z.string().nullish(),
        vote_average: z.number().optional(),
        seasons: z.array(season),
        translations: translations.optional(),
      })
      // TMDB leaves a season out when it does not exist.
      .transform((answer) => ({
        ...answer,
        details: seasonDetails.optional().parse(answer[key]),
      })),
    cacheSeconds: DAY,
    session,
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
      ...toListed('tv', show),
      title: textsOf(show.name, {}, show.translations).title,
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

const guest = z.object({
  id: z.number(),
  name: z.string(),
  character: z.string().nullish(),
  profile_path: image,
})
const episodeResponse = z.object({
  id: z.number(),
  name: z.string(),
  overview: z.string().nullish(),
  air_date: z.string().nullish(),
  runtime: z.number().nullish(),
  vote_average: z.number(),
  vote_count: z.number(),
  still_path: image,
  credits: z.object({
    cast: z.array(guest),
    guest_stars: z.array(guest),
    crew: z.array(
      z.object({
        id: z.number(),
        name: z.string(),
        job: z.string(),
        profile_path: image,
      }),
    ),
  }),
  images: z.object({ stills: z.array(picture) }),
})

export type Episode = Awaited<ReturnType<typeof fetchEpisode>>

/** One episode; its season gives the show around it and the neighbours. */
export async function fetchEpisode(
  id: number,
  seasonNumber: number,
  number: number,
  session: Session,
) {
  const [season, episode] = await Promise.all([
    fetchSeason(id, seasonNumber, session),
    requestTmdb({
      path: `/tv/${id}/season/${seasonNumber}/episode/${number}`,
      params: {
        append_to_response: 'credits,images',
        include_image_language: 'en,null',
      },
      schema: episodeResponse,
      cacheSeconds: DAY,
      session,
    }),
  ])
  const known = season.episodes.find((entry) => entry.number === number)
  const toGuest = (person: z.output<typeof guest>) => ({
    id: person.id,
    name: person.name,
    role: person.character || null,
    photo: person.profile_path,
  })
  return {
    show: season.show,
    season: { number: season.number, name: season.name, poster: season.poster },
    number,
    // The season has the English texts where a translation is missing.
    name: known?.name ?? episode.name,
    overview: known?.overview ?? (episode.overview || null),
    date: episode.air_date || null,
    runtime: episode.runtime || null,
    rating: episode.vote_count > 0 ? episode.vote_average : null,
    votes: episode.vote_count,
    still: episode.still_path,
    stills: pictures(episode.images.stills, STILLS_SHOWN),
    guests: episode.credits.guest_stars.map(toGuest),
    cast: episode.credits.cast.slice(0, CAST_SHOWN).map(toGuest),
    crew: mergeJobs(
      episode.credits.crew
        .filter(({ job }) => ['Director', 'Writer', 'Teleplay'].includes(job))
        .map((member) => ({
          id: member.id,
          name: member.name,
          job: jobName(member.job),
          photo: member.profile_path,
        })),
    ),
    previous:
      season.episodes.findLast((entry) => entry.number < number)?.number ??
      null,
    next:
      season.episodes.find((entry) => entry.number > number)?.number ?? null,
  }
}
const STILLS_SHOWN = 12
