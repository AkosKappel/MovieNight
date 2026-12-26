import { z } from 'zod'

import type { Kind } from '@/lib/browse'
import { requestTmdb, type Session, TmdbError } from './client'
import { releasesIn } from './film'
import {
  availabilityIn,
  DAY,
  genre,
  HOUR,
  type ListedTitle,
  listed,
  readable,
  toListed,
  watchProviders,
} from './shared'

const film = listed.extend({
  runtime: z.number().nullish(),
  genres: z.array(genre),
  origin_country: z.array(z.string()).nullish(),
  'watch/providers': watchProviders,
  credits: z.object({
    cast: z.array(z.object({ id: z.number(), order: z.number() })),
    crew: z.array(
      z.object({ id: z.number(), name: z.string(), job: z.string() }),
    ),
  }),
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
})
const show = listed.extend({
  'watch/providers': watchProviders,
  // Those of the latest season. All seasons together would be megabytes for a long show.
  credits: z.object({
    cast: z.array(z.object({ id: z.number(), order: z.number() })),
  }),
  origin_country: z.array(z.string()).nullish(),
  episode_run_time: z.array(z.number()),
  genres: z.array(genre),
  created_by: z.array(z.object({ id: z.number(), name: z.string() })),
  in_production: z.boolean(),
  last_episode_to_air: z
    .object({
      runtime: z.number().nullish(),
      season_number: z.number(),
      episode_number: z.number(),
    })
    .nullish(),
  next_episode_to_air: z
    .object({
      air_date: z.string().nullish(),
      season_number: z.number(),
      episode_number: z.number(),
    })
    .nullish(),
  seasons: z.array(
    z.object({ season_number: z.number(), episode_count: z.number() }),
  ),
})

const CAST_KEPT = 30
const castOf = (cast: { id: number; order: number }[]) =>
  cast
    .toSorted((a, b) => a.order - b.order)
    .slice(0, CAST_KEPT)
    .map(({ id }) => id)

const streamsIn = (
  region: string,
  providers: Parameters<typeof availabilityIn>[1],
): Stream[] =>
  (availabilityIn(region, providers)?.stream ?? []).map(({ id, name }) => ({
    id,
    name,
  }))

/** A streaming service that has a title. */
export interface Stream {
  id: number
  name: string
  /** The day the library first noticed it, if that was after the title was saved. */
  since?: string
}

/** What the library in the browser keeps of a title. */
export interface Facts extends ListedTitle {
  runtime: number | null
  genres: number[]
  /** Codes of the countries it comes from. */
  countries: string[]
  /** Directors, or the creators of a show. */
  makers: { id: number; name: string }[]
  /** Numbers of the people with the largest parts. */
  cast: number[]
  /** Where it can be streamed in the user's country. */
  streams: Stream[]
  /** In cinemas in the user's country, else the first release; the next episode of a show. */
  date: string | null
  inProduction?: boolean
  /** Without the specials. */
  seasons?: { number: number; episodes: number }[]
  lastAired?: { season: number; number: number } | null
  nextEpisode?: { season: number; number: number } | null
}

/** Null for a title TMDB does not have any more. */
export async function fetchFacts(
  kind: Kind,
  id: number,
  region: string,
  session: Session,
): Promise<Facts | null> {
  try {
    return await (kind === 'film' ? filmFacts : showFacts)(id, region, session)
  } catch (error) {
    if (error instanceof TmdbError && error.code === 'not_found') return null
    throw error
  }
}

async function filmFacts(id: number, region: string, session: Session) {
  const load = (session: Session) =>
    requestTmdb({
      path: `/movie/${id}`,
      params: { append_to_response: 'credits,release_dates,watch/providers' },
      schema: film,
      cacheSeconds: DAY,
      session,
    })
  const answer = await load(session)
  const [named] = await readable([answer], session, async (english) => [
    await load(english),
  ])
  const release = releasesIn(region, answer.release_dates.results).find(
    ({ type }) => type === 'cinema',
  )
  return {
    ...toListed('film', named),
    runtime: answer.runtime || null,
    genres: answer.genres.map(({ id }) => id),
    countries: answer.origin_country ?? [],
    makers: answer.credits.crew
      .filter(({ job }) => job === 'Director')
      .map(({ id, name }) => ({ id, name })),
    cast: castOf(answer.credits.cast),
    streams: streamsIn(region, answer['watch/providers']),
    date: release?.date ?? (answer.release_date || null),
  }
}

async function showFacts(id: number, region: string, session: Session) {
  const load = (session: Session) =>
    requestTmdb({
      path: `/tv/${id}`,
      params: { append_to_response: 'credits,watch/providers' },
      schema: show,
      cacheSeconds: DAY,
      session,
    })
  const answer = await load(session)
  const [named] = await readable([answer], session, async (english) => [
    await load(english),
  ])
  const last = answer.last_episode_to_air
  const next = answer.next_episode_to_air
  return {
    ...toListed('tv', named),
    runtime: answer.episode_run_time[0] || last?.runtime || null,
    genres: answer.genres.map(({ id }) => id),
    countries: answer.origin_country ?? [],
    makers: answer.created_by.map(({ id, name }) => ({ id, name })),
    cast: castOf(answer.credits.cast),
    streams: streamsIn(region, answer['watch/providers']),
    date: next?.air_date || null,
    nextEpisode: next
      ? { season: next.season_number, number: next.episode_number }
      : null,
    inProduction: answer.in_production,
    seasons: answer.seasons
      .filter(({ season_number }) => season_number > 0)
      .map(({ season_number, episode_count }) => ({
        number: season_number,
        episodes: episode_count,
      })),
    lastAired: last
      ? { season: last.season_number, number: last.episode_number }
      : null,
  }
}

const candidate = listed.extend({ original_title: z.string().optional() })
const CANDIDATES = 5

/** Films that could be the one with this name and year, and the one it surely is. */
export async function matchFilm(
  { name, year }: { name: string; year: number | null },
  session: Session,
): Promise<{ sure: ListedTitle | null; candidates: ListedTitle[] }> {
  const { results } = await requestTmdb({
    path: '/search/movie',
    params: { query: name, include_adult: 'false' },
    schema: z.object({ results: z.array(candidate) }),
    cacheSeconds: 24 * HOUR,
    // Letterboxd uses English titles.
    session: { ...session, locale: 'en' },
  })
  const sameName = results.filter(
    (entry) =>
      plain(entry.title) === plain(name) ||
      plain(entry.original_title) === plain(name),
  )
  const yearsOff = (entry: (typeof results)[number]) =>
    Math.abs((toListed('film', entry).year ?? 0) - (year ?? 0))
  const exact = sameName.filter((entry) => yearsOff(entry) === 0)
  // Sources differ by a year when a film had a festival premiere.
  const close = sameName.filter((entry) => yearsOff(entry) <= 1)
  const best = exact.length > 0 ? exact : close
  return {
    sure: best.length === 1 ? toListed('film', best[0]) : null,
    candidates: results
      .toSorted((a, b) => yearsOff(a) - yearsOff(b))
      .slice(0, CANDIDATES)
      .map((entry) => toListed('film', entry)),
  }
}

const plain = (text = '') =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^\p{L}\p{N}]/gu, '')
