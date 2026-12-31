import { z } from 'zod'

import { m } from '@/paraglide/messages.js'
import {
  byName,
  capitalize,
  intlLocale,
  languageName,
  regionName,
} from './format'

export type Kind = 'film' | 'tv'

/** TMDB's genres. A genre has the same ID in every language. */
export const genres: Record<Kind, Record<number, () => string>> = {
  film: {
    28: m.genre_action,
    12: m.genre_adventure,
    16: m.genre_animation,
    35: m.genre_comedy,
    80: m.genre_crime,
    99: m.genre_documentary,
    18: m.genre_drama,
    10751: m.genre_family,
    14: m.genre_fantasy,
    36: m.genre_history,
    27: m.genre_horror,
    10402: m.genre_music,
    9648: m.genre_mystery,
    10749: m.genre_romance,
    878: m.genre_scifi,
    53: m.genre_thriller,
    10752: m.genre_war,
    37: m.genre_western,
  },
  tv: {
    10759: m.genre_action_adventure,
    16: m.genre_animation,
    35: m.genre_comedy,
    80: m.genre_crime,
    99: m.genre_documentary,
    18: m.genre_drama,
    10751: m.genre_family,
    10762: m.genre_kids,
    9648: m.genre_mystery,
    10763: m.genre_news,
    10764: m.genre_reality,
    10765: m.genre_scifi_fantasy,
    10766: m.genre_soap,
    10767: m.genre_talk,
    10768: m.genre_war_politics,
    37: m.genre_western,
  },
}

/** For display; an object with numeric keys is always ordered by number. */
export const genreList = (kind: Kind) =>
  Object.entries(genres[kind])
    .map(([id, name]) => ({ id: Number(id), name: name() }))
    .sort(byName)

export const lists = {
  film: {
    popular: m.list_popular,
    trending: m.list_trending,
    'top-rated': m.list_top_rated,
    'in-cinemas': m.list_in_cinemas,
    upcoming: m.list_upcoming,
  },
  tv: {
    popular: m.list_popular,
    trending: m.list_trending,
    'top-rated': m.list_top_rated,
    'on-air': m.list_on_air,
  },
} as const

export const lengths = {
  short: m.length_short,
  medium: m.length_medium,
  long: m.length_long,
} as const

export const decades = [
  2020, 2010, 2000, 1990, 1980, 1970, 1960, 1950, 1940, 1930, 1920,
]
export const ratings = [6, 7, 8]
const languageCodes = [
  ...['en', 'cs', 'da', 'de', 'es', 'fr', 'hi', 'hu', 'it', 'ja', 'ko', 'no'],
  ...['pl', 'pt', 'sk', 'sv', 'tr', 'uk', 'zh'],
]
export const languageList = () =>
  languageCodes
    .map((code) => ({ code, name: capitalize(languageName(code)) }))
    .sort(byName)

const countryCodes = [
  ...['AR', 'AT', 'AU', 'BE', 'BR', 'CA', 'CH', 'CN', 'CZ', 'DE', 'DK', 'ES'],
  ...['FI', 'FR', 'GB', 'HK', 'HU', 'IE', 'IL', 'IN', 'IR', 'IT', 'JP', 'KR'],
  ...['MX', 'NL', 'NO', 'NZ', 'PL', 'PT', 'RO', 'SE', 'SK', 'TR', 'UA', 'US'],
]
export const countryList = () =>
  countryCodes.map((code) => ({ code, name: regionName(code) })).sort(byName)

/** As far as TMDB lets a list go. */
export const MAX_PAGES = 500
export const pageNumber = z.number().int().min(1).max(MAX_PAGES)

// Anything invalid in the address is ignored. A missing value means the default.
const optional = <T extends z.ZodType>(schema: T) =>
  schema.optional().catch(undefined)
const oneOf = (allowed: number[]) =>
  optional(z.number().refine((value) => allowed.includes(value)))

/** The first film was shot in 1888. */
export const FIRST_YEAR = 1888
export const LAST_YEAR = 2100
const year = optional(z.number().int().min(FIRST_YEAR).max(LAST_YEAR))

/** One genre, or several that a title must all have. */
const genreIds = (kind: Kind) => {
  const allowed = Object.keys(genres[kind]).map(Number)
  const one = z.number().refine((value) => allowed.includes(value))
  const several = z.array(one).min(1).max(allowed.length)
  return {
    genre: optional(z.union([one, several])),
    /** Genres a title must not have. */
    without: optional(several),
  }
}

const sorts = ['newest', 'oldest', 'revenue'] as const
const id = optional(z.number().int().positive())

const shared = {
  studio: id,
  keyword: id,
  // The world map leads to countries the filter does not offer.
  country: optional(z.string().regex(/^[A-Z]{2}$/)),
  services: optional(z.array(z.number().int().positive()).min(1).max(50)),
  /** First and last year. */
  from: year,
  to: year,
  /** Trending is about this week, or only today. */
  when: optional(z.literal('day')),
  rating: oneOf(ratings),
  language: optional(z.enum(languageCodes)),
}
export const filmFilters = z.object({
  list: optional(z.enum(['trending', 'top-rated', 'in-cinemas', 'upcoming'])),
  ...genreIds('film'),
  length: optional(z.enum(['short', 'medium', 'long'])),
  sort: optional(z.enum(sorts)),
  ...shared,
})
export const tvFilters = z.object({
  list: optional(z.enum(['trending', 'top-rated', 'on-air'])),
  sort: optional(z.enum(['newest', 'oldest'])),
  network: id,
  ...genreIds('tv'),
  ...shared,
})

export interface Filters {
  list?:
    | 'popular'
    | 'trending'
    | 'top-rated'
    | 'in-cinemas'
    | 'upcoming'
    | 'on-air'
  genre?: number | number[]
  without?: number[]
  from?: number
  to?: number
  when?: 'day'
  length?: keyof typeof lengths
  rating?: number
  language?: string
  /** Streaming services, any of which will do. */
  services?: number[]
  sort?: (typeof sorts)[number]
  /** Code of the country of origin. */
  country?: string
  studio?: number
  network?: number
  keyword?: number
}

export const subjectTypes = ['studio', 'network', 'keyword'] as const
export type SubjectType = (typeof subjectTypes)[number]

/** What the list is about, such as one studio. */
export function subjectOf(filters: Filters) {
  if (!allowsFilters(filters)) return undefined
  const type = subjectTypes.find((name) => filters[name])
  return type && { type, id: filters[type] as number }
}

/** TMDB's trending lists cannot be narrowed down. */
export const allowsFilters = ({ list }: Filters) => list !== 'trending'

export const genresOf = ({ genre }: Filters) =>
  genre === undefined ? [] : [genre].flat()

/** As the address holds them: a single genre stays a plain number. */
export const genreFilter = (ids: number[]): Filters['genre'] =>
  ids.length > 1 ? ids : ids[0]

/** The genre a list is named after, which takes exactly one. */
export function mainGenre(filters: Filters) {
  const ids = genresOf(filters)
  return allowsFilters(filters) && ids.length === 1 ? ids[0] : undefined
}

/** Such as "1990s", "1994 – 2001" or "From 1994". */
export function yearsName({ from, to }: Filters) {
  if (from && to) {
    return from % 10 === 0 && to === from + 9
      ? m.filter_decade_value({ decade: from, end: to })
      : from === to
        ? `${from}`
        : `${from} – ${to}`
  }
  if (from) return m.filter_years_since({ year: from })
  return to && m.filter_years_until({ year: to })
}

/** The other lists have an order of their own. */
export const allowsSort = ({ list }: Filters) => !list || list === 'popular'

export const searchTypes = [
  'film',
  'tv',
  'person',
  'series',
  'studio',
  'keyword',
] as const
export const searchFilters = z.object({
  // A film can be called 1917, which the router reads as a number.
  q: optional(z.coerce.string().trim().max(100)),
  type: optional(z.enum(searchTypes)),
})
export type Search = z.output<typeof searchFilters>

/** These lists are about release dates already. */
export const allowsYears = ({ list }: Filters) => !list || list === 'top-rated'

/** What is in cinemas is not on a streaming service yet. */
export const allowsServices = ({ list }: Filters) =>
  list !== 'in-cinemas' && list !== 'upcoming' && list !== 'trending'

const headings = {
  film: {
    popular: [m.heading_film_popular, m.heading_film_popular_genre],
    'top-rated': [m.heading_film_top, m.heading_film_top_genre],
    'in-cinemas': [m.heading_film_cinemas, m.heading_film_cinemas_genre],
    upcoming: [m.heading_film_upcoming, m.heading_film_upcoming_genre],
  },
  tv: {
    popular: [m.heading_tv_popular, m.heading_tv_popular_genre],
    'top-rated': [m.heading_tv_top, m.heading_tv_top_genre],
    'on-air': [m.heading_tv_on_air, m.heading_tv_on_air_genre],
  },
} as const

/** Such as "Top rated crime shows" or "Horror films in cinemas". */
export function headingFor(kind: Kind, filters: Filters) {
  const { list = 'popular' } = filters
  if (list === 'trending') {
    return kind === 'film' ? m.heading_film_trending() : m.heading_tv_trending()
  }
  const [plain, withGenre] =
    (headings[kind] as Partial<typeof headings.film & typeof headings.tv>)[
      list
    ] ?? headings[kind].popular
  const genre = mainGenre(filters)
  const name = genre && genres[kind][genre]?.()
  return name
    ? capitalize(withGenre({ genre: name.toLocaleLowerCase(intlLocale()) }))
    : plain()
}
