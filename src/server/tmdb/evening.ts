import { z } from 'zod'

import { BREAK_MINUTES } from '@/lib/evening'
import { type MoodName, moods } from '@/lib/moods'
import { requestTmdb, type Session } from './client'
import {
  DAY,
  HOUR,
  type ListedTitle,
  listed,
  readable,
  toListed,
} from './shared'

export interface EveningFilters {
  /** From the start of the film to the end of the evening. */
  minutes: number
  mood?: MoodName
  /** Streaming services, any of which will do. */
  services: number[]
  /** Genres nobody wants to see. */
  vetoes?: number[]
}

/** A film that could be suggested, with what the picker needs to know. */
export interface Candidate extends ListedTitle {
  genres: number[]
  votes: number
}

const SHORTEST_FILM = 60
const RATING_NEEDED = 6.3
const VOTES_NEEDED = 250
const PAGES = [1, 2]

/** Good films that fit the evening. */
export const eveningParams = (
  { minutes, mood, services, vetoes = [] }: EveningFilters,
  region: string,
) => ({
  include_adult: 'false',
  'vote_average.gte': String(RATING_NEEDED),
  'vote_count.gte': String(VOTES_NEEDED),
  'with_runtime.gte': String(SHORTEST_FILM),
  'with_runtime.lte': String(minutes),
  ...(mood && {
    with_genres: moods[mood].genres.join('|'),
  }),
  ...((mood || vetoes.length > 0) && {
    without_genres: [...(mood ? moods[mood].without : []), ...vetoes].join(),
  }),
  // At home, so nothing that is only in cinemas.
  watch_region: region,
  with_watch_monetization_types: 'flatrate|free|ads|rent|buy',
  ...(services.length > 0 && {
    with_watch_providers: services.join('|'),
    with_watch_monetization_types: 'flatrate|free|ads',
  }),
})

const entry = listed.extend({ genre_ids: z.array(z.number()) })
const page = z.object({ results: z.array(entry), total_results: z.number() })

const discover = (params: Record<string, string>, session: Session) =>
  requestTmdb({
    path: '/discover/movie',
    params,
    schema: page,
    cacheSeconds: 6 * HOUR,
    session,
  })

async function candidates(params: Record<string, string>, session: Session) {
  const { results } = await discover(params, session)
  const named = await readable(
    results,
    session,
    async (english) => (await discover(params, english)).results,
  )
  return named.map((film): Candidate => {
    return {
      ...toListed('film', film),
      genres: film.genre_ids,
      votes: film.vote_count ?? 0,
    }
  })
}

export type Drop = 'mood' | 'services' | 'time'

/** Films for tonight, and when there are none, which condition to give up. */
export async function fetchEvening(
  filters: EveningFilters,
  region: string,
  session: Session,
): Promise<{ pool: Candidate[]; relax: { drop: Drop; total: number }[] }> {
  const params = eveningParams(filters, region)
  const lists = await Promise.all(
    // The most watched, and the best rated that fewer know.
    ['popularity.desc', 'vote_average.desc'].flatMap((sort_by) =>
      PAGES.map((page) =>
        candidates({ ...params, sort_by, page: String(page) }, session),
      ),
    ),
  )
  const pool = [
    ...new Map(lists.flat().map((film) => [film.id, film])).values(),
  ]
  return {
    pool,
    relax: pool.length > 0 ? [] : await relax(filters, region, session),
  }
}

/** How many films there would be without each condition, the most helpful first. */
async function relax(
  filters: EveningFilters,
  region: string,
  session: Session,
) {
  const without: [Drop, EveningFilters][] = [
    ['time', { ...filters, minutes: 240 }],
  ]
  if (filters.mood) without.push(['mood', { ...filters, mood: undefined }])
  if (filters.services.length > 0) {
    without.push(['services', { ...filters, services: [] }])
  }
  const counted = await Promise.all(
    without.map(async ([drop, rest]) => ({
      drop,
      total: (await discover(eveningParams(rest, region), session))
        .total_results,
    })),
  )
  return counted
    .filter(({ total }) => total > 0)
    .sort((a, b) => b.total - a.total)
}

const LINK_KEYWORDS = 3

/** What two films have in common. */
export interface FilmLink {
  type: 'director' | 'actor' | 'keyword'
  name: string
}

/** Films that share a director, a lead actor or a theme with the first and fit in after it. */
export async function fetchSeconds(
  first: number,
  filters: EveningFilters,
  region: string,
  session: Session,
): Promise<{ link: FilmLink; films: Candidate[] }[]> {
  const film = await requestTmdb({
    path: `/movie/${first}`,
    params: { append_to_response: 'credits,keywords' },
    schema: z.object({
      runtime: z.number().nullish(),
      credits: z.object({
        cast: z.array(z.object({ id: z.number(), name: z.string() })),
        crew: z.array(
          z.object({ id: z.number(), name: z.string(), job: z.string() }),
        ),
      }),
      keywords: z.object({
        keywords: z.array(z.object({ id: z.number(), name: z.string() })),
      }),
    }),
    cacheSeconds: DAY,
    session,
  })
  const minutes = filters.minutes - (film.runtime ?? 120) - BREAK_MINUTES
  if (minutes < SHORTEST_FILM) return []
  // The link is the point of the evening, so the mood gives way.
  const params = eveningParams({ ...filters, mood: undefined, minutes }, region)
  const director = film.credits.crew.find(({ job }) => job === 'Director')
  const links = [
    ...(director
      ? [{ type: 'director', param: 'with_crew', ...director } as const]
      : []),
    ...film.credits.cast
      .slice(0, 2)
      .map(
        (actor) => ({ type: 'actor', param: 'with_cast', ...actor }) as const,
      ),
    ...film.keywords.keywords
      .slice(0, LINK_KEYWORDS)
      .map(
        (keyword) =>
          ({ type: 'keyword', param: 'with_keywords', ...keyword }) as const,
      ),
  ]
  const answers = await Promise.all(
    links.map(async ({ type, param, id, name }) => ({
      link: { type, name },
      films: (
        await candidates(
          { ...params, [param]: String(id), 'vote_count.gte': '80' },
          session,
        )
      ).filter((other) => other.id !== first),
    })),
  )
  return answers.filter(({ films }) => films.length > 0)
}
