import { z } from 'zod'

import {
  allowsDecade,
  allowsServices,
  type Filters,
  type Kind,
  MAX_PAGES,
} from '@/lib/browse'
import { requestTmdb, type Session } from './client'
import {
  departmentName,
  HOUR,
  image,
  kindOf,
  type ListedTitle,
  listed,
  readable,
  toListed,
} from './shared'

const NEWS = '10763'
const TALK = '10767'
const SOAP = '10766'
const DOCUMENTARY = '99'
const TV_FILM = '10770'
/** How long a film counts as being in cinemas, and how far ahead "upcoming" looks. */
const CINEMA_DAYS = 45
const UPCOMING_DAYS = 120
/** TMDB knows hardly any Slovak release dates, and Czech cinemas show the same films. */
const CINEMA_REGION: Record<string, string> = { SK: 'CZ' }

/** Votes a title needs for a ranking, so that a few early fans cannot lead it. */
function votesNeeded(kind: Kind, { genre, decade, length, language }: Filters) {
  if (language) return 50
  if (genre || decade || length) return 500
  return kind === 'film' ? 3000 : 2000
}

/** The query for TMDB's discover endpoint. */
export function discoverParams(
  kind: Kind,
  filters: Filters,
  region: string,
  today: Date,
) {
  const { list, genre, decade, length, rating, language, services } = filters
  const day = (offset: number) =>
    new Date(today.getTime() + offset * DAY_MS).toISOString().slice(0, 10)
  const params: Record<string, string> = {
    include_adult: 'false',
    sort_by: list === 'top-rated' ? 'vote_average.desc' : 'popularity.desc',
  }

  if (list === 'top-rated') {
    params['vote_count.gte'] = String(votesNeeded(kind, filters))
  } else if (rating) params['vote_count.gte'] = '50'
  if (rating) params['vote_average.gte'] = String(rating)

  if (genre) params.with_genres = String(genre)
  // Daily news, talk shows and soaps would fill every TV list. For top rated films
  // TMDB leaves these out too.
  else if (kind === 'tv') params.without_genres = `${NEWS},${TALK},${SOAP}`
  else if (list === 'top-rated') {
    params.without_genres = `${DOCUMENTARY},${TV_FILM}`
  }

  if (language) params.with_original_language = language
  if (decade && allowsDecade(filters)) {
    const field = kind === 'film' ? 'primary_release_date' : 'first_air_date'
    params[`${field}.gte`] = `${decade}-01-01`
    params[`${field}.lte`] = `${decade + 9}-12-31`
  }
  if (length === 'short') params['with_runtime.lte'] = '89'
  if (length === 'medium') {
    params['with_runtime.gte'] = '90'
    params['with_runtime.lte'] = '120'
  }
  if (length === 'long') params['with_runtime.gte'] = '121'

  if (list === 'in-cinemas' || list === 'upcoming') {
    const [from, to] =
      list === 'in-cinemas' ? [-CINEMA_DAYS, 0] : [1, UPCOMING_DAYS]
    params.region = CINEMA_REGION[region] ?? region
    params.with_release_type = '2|3'
    params['release_date.gte'] = day(from)
    params['release_date.lte'] = day(to)
  }
  if (list === 'on-air') {
    params['air_date.gte'] = day(0)
    params['air_date.lte'] = day(7)
  }
  if (services && allowsServices(filters)) {
    params.watch_region = region
    params.with_watch_providers = services.join('|')
    params.with_watch_monetization_types = 'flatrate|free|ads'
  }
  return params
}
const DAY_MS = 24 * 60 * 60 * 1000

const page = z.object({
  results: z.array(listed),
  total_pages: z.number(),
  total_results: z.number(),
})

/** The first pages of a filtered list, one request each. */
export async function fetchTitles(
  kind: Kind,
  filters: Filters,
  region: string,
  session: Session,
) {
  const params = discoverParams(kind, filters, region, new Date())
  const pages = filters.pages ?? 1
  const load = (number: number, session: Session) =>
    requestTmdb({
      path: `/discover/${kind === 'film' ? 'movie' : 'tv'}`,
      params: { ...params, page: String(number) },
      schema: page,
      cacheSeconds: 6 * HOUR,
      session,
    })
  const answers = await Promise.all(
    Array.from({ length: pages }, async (_, i) => {
      const answer = await load(i + 1, session)
      const results = await readable(
        answer.results,
        session,
        async (english) => (await load(i + 1, english)).results,
      )
      return { ...answer, results }
    }),
  )
  const titles = answers.flatMap((answer) =>
    answer.results.map((entry) => toListed(kind, entry)),
  )
  return {
    // A title can move to the next page between two requests.
    titles: [...new Map(titles.map((title) => [title.id, title])).values()],
    total: answers[0].total_results,
    hasMore: pages < Math.min(answers[0].total_pages, MAX_PAGES),
  }
}

/** Films and shows people look at most this week. */
export async function fetchTrending(session: Session) {
  const load = async (session: Session) => {
    const answer = await requestTmdb({
      path: '/trending/all/week',
      schema: z.object({ results: z.array(listed) }),
      cacheSeconds: 6 * HOUR,
      session,
    })
    return answer.results
  }
  const results = await readable(await load(session), session, load)
  return results.flatMap((entry) => {
    const kind = kindOf(entry.media_type)
    return kind
      ? { ...toListed(kind, entry), overview: entry.overview || null }
      : []
  })
}

const searchEntry = listed.extend({
  profile_path: image,
  known_for_department: z.string().nullish(),
})

export type SearchResults = Awaited<ReturnType<typeof fetchSearch>>

export async function fetchSearch(query: string, session: Session) {
  const load = async (session: Session) => {
    const answer = await requestTmdb({
      path: '/search/multi',
      params: { query, include_adult: 'false' },
      schema: z.object({ results: z.array(searchEntry) }),
      cacheSeconds: HOUR,
      session,
    })
    return answer.results
  }
  const results = await readable(await load(session), session, load)
  const titles: ListedTitle[] = []
  const people: {
    id: number
    name: string
    role: string | null
    photo: string | null
  }[] = []
  for (const entry of results) {
    const kind = kindOf(entry.media_type)
    if (kind) titles.push(toListed(kind, entry))
    else if (entry.media_type === 'person') {
      people.push({
        id: entry.id,
        name: entry.name ?? 'Unknown',
        role: entry.known_for_department
          ? departmentName(entry.known_for_department)
          : null,
        photo: entry.profile_path,
      })
    }
  }
  return { titles, people }
}
