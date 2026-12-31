import { z } from 'zod'

import {
  allowsFilters,
  allowsServices,
  allowsSort,
  allowsYears,
  type Filters,
  genresOf,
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

const NEWS = 10763
const TALK = 10767
const SOAP = 10766
const DOCUMENTARY = 99
const TV_FILM = 10770
/** How long a film counts as being in cinemas, and how far ahead "upcoming" looks. */
const CINEMA_DAYS = 45
const UPCOMING_DAYS = 120
/** TMDB knows hardly any Slovak release dates, and Czech cinemas show the same films. */
const CINEMA_REGION: Record<string, string> = { SK: 'CZ' }

/** Votes a title needs for a ranking, so that a few early fans cannot lead it. */
function votesNeeded(kind: Kind, filters: Filters) {
  const { from, to, length, language, country } = filters
  if (language || country || subjectOf(filters)) return 50
  if (genresOf(filters).length > 0 || from || to || length) return 500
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
  const { list, from, to, length, rating, language, services } = filters
  const genres = genresOf(filters)
  const without = [...(filters.without ?? [])]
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

  if (genres.length > 0) params.with_genres = genres.join(',')
  // Daily news, talk shows and soaps would fill every TV list. For top rated films
  // TMDB leaves these out too.
  else if (kind === 'tv') without.push(NEWS, TALK, SOAP)
  else if (list === 'top-rated') without.push(DOCUMENTARY, TV_FILM)
  if (without.length > 0) {
    params.without_genres = [...new Set(without)].join(',')
  }

  if (language) params.with_original_language = language
  if (allowsYears(filters)) {
    const field = dateField(kind)
    if (from) params[`${field}.gte`] = `${from}-01-01`
    if (to) {
      const end = `${to}-12-31`
      const latest = params[`${field}.lte`]
      params[`${field}.lte`] = latest && latest < end ? latest : end
    }
  }
  if (length === 'short') {
    // TMDB uses 0 for an unknown length.
    params['with_runtime.gte'] = '1'
    params['with_runtime.lte'] = '89'
  }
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

/** One page of a filtered list. */
export async function fetchTitles(
  kind: Kind,
  filters: Filters,
  region: string,
  session: Session,
  number = 1,
) {
  const type = kind === 'film' ? 'movie' : 'tv'
  const load = (session: Session) =>
    requestTmdb({
      path: allowsFilters(filters)
        ? `/discover/${type}`
        : `/trending/${type}/${filters.when ?? 'week'}`,
      params: {
        ...(allowsFilters(filters) &&
          discoverParams(kind, filters, region, new Date())),
        page: String(number),
      },
      schema: page,
      cacheSeconds: 6 * HOUR,
      session,
    })
  const answer = await load(session)
  const results = await readable(
    answer.results,
    session,
    async (english) => (await load(english)).results,
  )
  return {
    titles: results.map((entry) => toListed(kind, entry)),
    total: answer.total_results,
    hasMore: number < Math.min(answer.total_pages, MAX_PAGES),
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
  { q: query, type }: Search,
  page: number,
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
    found.hasMore ||= page < Math.min(answer.total_pages, MAX_PAGES)
    return answer.results
  }
  const addSeries = (entries: z.output<typeof series>[]) => {
    found.series = entries.map(({ id, name, poster_path }) => ({
      id,
      name,
      poster: poster_path,
    }))
  }

  if (type === 'series') {
    addSeries(await load('collection', series, session))
  } else if (type === 'studio' || type === 'keyword') {
    const entries = await load(
      type === 'studio' ? 'company' : type,
      company,
      session,
    )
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
      load(single ?? 'multi', searchEntry, session).then((results) =>
        readable(results, session, (english) =>
          load(single ?? 'multi', searchEntry, english),
        ),
      ),
      type ? [] : load('collection', series, session),
    ])
    for (const entry of entries) {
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
