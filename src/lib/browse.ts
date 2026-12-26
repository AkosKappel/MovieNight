import { z } from 'zod'

export type Kind = 'film' | 'tv'

/** TMDB's genres. A genre has the same ID in every language. */
export const genres: Record<Kind, Record<number, string>> = {
  film: {
    28: 'Action',
    12: 'Adventure',
    16: 'Animation',
    35: 'Comedy',
    80: 'Crime',
    99: 'Documentary',
    18: 'Drama',
    10751: 'Family',
    14: 'Fantasy',
    36: 'History',
    27: 'Horror',
    10402: 'Music',
    9648: 'Mystery',
    10749: 'Romance',
    878: 'Science fiction',
    53: 'Thriller',
    10752: 'War',
    37: 'Western',
  },
  tv: {
    10759: 'Action and adventure',
    16: 'Animation',
    35: 'Comedy',
    80: 'Crime',
    99: 'Documentary',
    18: 'Drama',
    10751: 'Family',
    10762: 'Kids',
    9648: 'Mystery',
    10763: 'News',
    10764: 'Reality',
    10765: 'Sci-fi and fantasy',
    10766: 'Soap',
    10767: 'Talk',
    10768: 'War and politics',
    37: 'Western',
  },
}

/** For display; an object with numeric keys is always ordered by number. */
export const genreList = (kind: Kind) =>
  Object.entries(genres[kind])
    .map(([id, name]) => ({ id: Number(id), name }))
    .sort((a, b) => a.name.localeCompare(b.name))

export const lists = {
  film: {
    popular: 'Popular',
    'top-rated': 'Top rated',
    'in-cinemas': 'In cinemas',
    upcoming: 'Upcoming',
  },
  tv: {
    popular: 'Popular',
    'top-rated': 'Top rated',
    'on-air': 'On air this week',
  },
} as const

export const lengths = {
  short: 'Under 90 min',
  medium: '90 to 120 min',
  long: 'Over 2 hours',
} as const

export const decades = [
  2020, 2010, 2000, 1990, 1980, 1970, 1960, 1950, 1940, 1930, 1920,
]
export const ratings = [6, 7, 8]
const languageCodes = [
  ...['en', 'cs', 'da', 'de', 'es', 'fr', 'hi', 'hu', 'it', 'ja', 'ko', 'no'],
  ...['pl', 'pt', 'sk', 'sv', 'tr', 'uk', 'zh'],
]
const languageNames = new Intl.DisplayNames('en', { type: 'language' })
export const languages = languageCodes
  .map((code) => ({ code, name: languageNames.of(code) ?? code }))
  .sort((a, b) => a.name.localeCompare(b.name))

export const MAX_PAGES = 10

// Anything invalid in the address is ignored. A missing value means the default.
const optional = <T extends z.ZodType>(schema: T) =>
  schema.optional().catch(undefined)
const oneOf = (allowed: number[]) =>
  optional(z.number().refine((value) => allowed.includes(value)))

const shared = {
  services: optional(z.array(z.number().int().positive()).min(1).max(50)),
  decade: oneOf(decades),
  rating: oneOf(ratings),
  language: optional(z.enum(languageCodes)),
  pages: optional(z.number().int().min(2).max(MAX_PAGES)),
}
export const filmFilters = z.object({
  list: optional(z.enum(['top-rated', 'in-cinemas', 'upcoming'])),
  genre: oneOf(Object.keys(genres.film).map(Number)),
  length: optional(z.enum(['short', 'medium', 'long'])),
  ...shared,
})
export const tvFilters = z.object({
  list: optional(z.enum(['top-rated', 'on-air'])),
  genre: oneOf(Object.keys(genres.tv).map(Number)),
  ...shared,
})

export interface Filters {
  list?: 'top-rated' | 'in-cinemas' | 'upcoming' | 'on-air'
  genre?: number
  decade?: number
  length?: keyof typeof lengths
  rating?: number
  language?: string
  /** Streaming services, any of which will do. */
  services?: number[]
  pages?: number
}

/** These lists are about release dates already. */
export const allowsDecade = ({ list }: Filters) => !list || list === 'top-rated'

/** What is in cinemas is not on a streaming service yet. */
export const allowsServices = ({ list }: Filters) =>
  list !== 'in-cinemas' && list !== 'upcoming'

/** Such as "Top rated crime shows" or "Horror films in cinemas". */
export function headingFor(kind: Kind, { list, genre }: Filters) {
  const noun = kind === 'film' ? 'films' : 'shows'
  const name = genre && genres[kind][genre]
  const what = name ? `${name.toLowerCase()} ${noun}` : noun
  const heading = {
    popular: name ? what : `popular ${noun}`,
    'top-rated': `top rated ${what}`,
    'in-cinemas': `${what} in cinemas`,
    upcoming: `upcoming ${what}`,
    'on-air': `${what} on air this week`,
  }[list ?? 'popular']
  return heading[0].toUpperCase() + heading.slice(1)
}
