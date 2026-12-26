import { z } from 'zod'

import {
  allowsDecade,
  allowsServices,
  allowsSort,
  type Filters,
  type Kind,
  MAX_PAGES,
  type Search,
  type SubjectType,
  subjectOf,
} from '@/lib/browse'
import { requestTmdb, type Session } from './client'
import {
  type Credit,
  company,
  DAY,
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
function votesNeeded(kind: Kind, filters: Filters) {
  const { genre, decade, length, language, country } = filters
  if (language || country || subjectOf(filters)) return 50
  if (genre || decade || length) return 500
  return kind === 'film' ? 3000 : 2000
}

const dateField = (kind: Kind) =>
  kind === 'film' ? 'primary_release_date' : 'first_air_date'

const orders = {
  popular: () => 'popularity.desc',
  newest: (kind: Kind) => `${dateField(kind)}.desc`,
  oldest: (kind: Kind) => `${dateField(kind)}.asc`,
  revenue: (kind: Kind) =>
    kind === 'film' ? 'revenue.desc' : 'popularity.desc',
}

/** The query for TMDB's discover endpoint. */
export function discoverParams(
  kind: Kind,
  filters: Filters,
  region: string,
  today: Date,
) {
  const { list, genre, decade, length, rating, language, services } = filters
  const sort = allowsSort(filters) ? filters.sort : undefined
  const day = (offset: number) =>
    new Date(today.getTime() + offset * DAY_MS).toISOString().slice(0, 10)
  const params: Record<string, string> = {
    include_adult: 'false',
    sort_by:
      list === 'top-rated'
        ? 'vote_average.desc'
        : orders[sort ?? 'popular'](kind),
  }

  if (list === 'top-rated') {
    params['vote_count.gte'] = String(votesNeeded(kind, filters))
  } else if (rating) params['vote_count.gte'] = '50'
  if (rating) params['vote_average.gte'] = String(rating)
  // By date, unknown and unreleased titles would come first.
  if (sort === 'newest' || sort === 'oldest') {
    params['vote_count.gte'] ??= '20'
    params[`${dateField(kind)}.lte`] = day(0)
  }
  if (filters.studio) params.with_companies = String(filters.studio)
  if (filters.network) params.with_networks = String(filters.network)
  if (filters.keyword) params.with_keywords = String(filters.keyword)
  if (filters.country) params.with_origin_country = filters.country

  if (genre) params.with_genres = String(genre)
  // Daily news, talk shows and soaps would fill every TV list. For top rated films
  // TMDB leaves these out too.
  else if (kind === 'tv') params.without_genres = `${NEWS},${TALK},${SOAP}`
  else if (list === 'top-rated') {
    params.without_genres = `${DOCUMENTARY},${TV_FILM}`
  }

  if (language) params.with_original_language = language
  if (decade && allowsDecade(filters)) {
    const field = dateField(kind)
    params[`${field}.gte`] = `${decade}-01-01`
    const end = `${decade + 9}-12-31`
    const latest = params[`${field}.lte`]
    params[`${field}.lte`] = latest && latest < end ? latest : end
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

export interface Subject {
  type: SubjectType
  id: number
  name: string
  logo: string | null
}

/** The studio, network or theme a list is about. */
export async function fetchSubject(
  type: SubjectType,
  id: number,
  session: Session,
): Promise<Subject> {
  const path = { studio: 'company', network: 'network', keyword: 'keyword' }
  const { name, logo_path } = await requestTmdb({
    path: `/${path[type]}/${id}`,
    schema: company,
    cacheSeconds: 7 * DAY,
    session,
  })
  return { type, id, name, logo: logo_path }
}

const searchEntry = listed.extend({
  profile_path: image,
  known_for_department: z.string().nullish(),
})
const series = z.object({
  id: z.number(),
  name: z.string(),
  poster_path: image,
})

export type SearchResults = Awaited<ReturnType<typeof fetchSearch>>

/** Everything that matches, or one kind of it, page by page. */
export async function fetchSearch(
  { q: query, type, pages = 1 }: Search,
  session: Session,
) {
  const found = {
    titles: [] as ListedTitle[],
    people: [] as Credit[],
    series: [] as { id: number; name: string; poster: string | null }[],
    subjects: [] as Subject[],
    hasMore: false,
  }
  const load = async <T extends z.ZodType>(
    path: string,
    entry: T,
    page: number,
    session: Session,
  ) => {
    const answer = await requestTmdb({
      path: `/search/${path}`,
      params: {
        query: query ?? '',
        include_adult: 'false',
        page: String(page),
      },
      schema: z.object({ results: z.array(entry), total_pages: z.number() }),
      cacheSeconds: HOUR,
      session,
    })
    found.hasMore ||= page === pages && pages < answer.total_pages
    return answer.results
  }
  const numbers = Array.from({ length: pages }, (_, i) => i + 1)
  const all = async <T extends z.ZodType>(path: string, entry: T) =>
    (
      await Promise.all(numbers.map((page) => load(path, entry, page, session)))
    ).flat()

  const addSeries = (entries: z.output<typeof series>[]) => {
    found.series = entries.map(({ id, name, poster_path }) => ({
      id,
      name,
      poster: poster_path,
    }))
  }

  if (type === 'series') addSeries(await all('collection', series))
  else if (type === 'studio' || type === 'keyword') {
    const entries = await all(type === 'studio' ? 'company' : type, company)
    found.subjects = entries.map((entry) => ({
      type,
      id: entry.id,
      name: entry.name,
      logo: entry.logo_path,
    }))
  } else {
    const path = { film: 'movie', tv: 'tv', person: 'person' } as const
    const single = type && path[type]
    const [entries, inSeries] = await Promise.all([
      Promise.all(
        numbers.map(async (page) =>
          readable(
            await load(single ?? 'multi', searchEntry, page, session),
            session,
            (english) => load(single ?? 'multi', searchEntry, page, english),
          ),
        ),
      ),
      type ? [] : load('collection', series, 1, session),
    ])
    for (const entry of entries.flat()) {
      const mediaType = single ?? entry.media_type
      const kind = kindOf(mediaType)
      if (kind) found.titles.push(toListed(kind, entry))
      else if (mediaType === 'person') {
        found.people.push({
          id: entry.id,
          name: entry.name ?? '',
          role: entry.known_for_department
            ? departmentName(entry.known_for_department)
            : null,
          photo: entry.profile_path,
        })
      }
    }
    addSeries(inSeries.slice(0, SERIES_BESIDE))
    // With everything in one list, the next pages are full of far matches.
    if (!type) found.hasMore = false
  }
  return found
}
const SERIES_BESIDE = 5
