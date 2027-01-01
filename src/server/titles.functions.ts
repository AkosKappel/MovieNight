import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

import {
  type Filters,
  filmFilters,
  MAX_PAGES,
  pageNumber,
  searchFilters,
  subjectOf,
  tvFilters,
} from '@/lib/browse'
import { eveningFilters } from '@/lib/evening'
import { festivalFilters, festivalOn } from '@/lib/festival'
import { changeNames } from '@/lib/like'
import { FILMS_PER_ROUND } from '@/lib/room'
import { SEEDS } from '@/library/suggest'
import { compare } from './compare'
import { readSettings, settings, writeSettings } from './settings'
import { getSource, type Source } from './source'
import { TmdbError } from './tmdb/client'
import { mayLookUp, refuse, visitor } from './visitor'

async function limitLookups() {
  if (!(await mayLookUp())) refuse('Too many questions')
}

const HOME_STRIP = 12
const HOME_RANKING = 10

const id = z.number().int().positive()
const title = z.object({ kind: z.enum(['film', 'tv']), id })

export const getFilm = createServerFn({ method: 'GET' })
  .validator(id)
  .handler(async ({ data }) => {
    const { region, services } = readSettings()
    return {
      title: await find((source) => source.film(data, region)),
      region,
      services,
    }
  })

export const getShow = createServerFn({ method: 'GET' })
  .validator(id)
  .handler(async ({ data }) => {
    const { region, services } = readSettings()
    return {
      title: await find((source) => source.show(data, region)),
      region,
      services,
    }
  })

export const getSeason = createServerFn({ method: 'GET' })
  .validator(z.object({ show: id, number: z.number().int().min(0) }))
  .handler(({ data }) =>
    find((source) => source.season(data.show, data.number)),
  )

export const getCollection = createServerFn({ method: 'GET' })
  .validator(id)
  .handler(({ data }) => find((source) => source.collection(data)))

export const getPerson = createServerFn({ method: 'GET' })
  .validator(id)
  .handler(({ data }) => find((source) => source.person(data)))

export const getCredits = createServerFn({ method: 'GET' })
  .validator(title)
  .handler(({ data }) => find((source) => source.credits(data.kind, data.id)))

export const getMedia = createServerFn({ method: 'GET' })
  .validator(title)
  .handler(({ data }) => find((source) => source.media(data.kind, data.id)))

export const getEpisode = createServerFn({ method: 'GET' })
  .validator(
    z.object({ show: id, season: z.number().int().min(0), number: id }),
  )
  .handler(({ data }) =>
    find((source) => source.episode(data.show, data.season, data.number)),
  )

export const getReviews = createServerFn({ method: 'GET' })
  .validator(title)
  .handler(({ data }) => find((source) => source.reviews(data.kind, data.id)))

export const getPeople = createServerFn({ method: 'GET' })
  .validator(pageNumber)
  .handler(async ({ data: page }) => {
    const { people, hasMore } = await (await getSource()).people(page)
    return { people, hasMore: hasMore && page < MAX_PAGES }
  })

const list = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('film'), filters: filmFilters }),
  z.object({ kind: z.literal('tv'), filters: tvFilters }),
])

/** The first page of a list, and what the filters above it need. */
export const getTitles = createServerFn({ method: 'GET' })
  .validator(list)
  .handler(async ({ data }) => {
    const source = await getSource()
    const { region, services } = readSettings()
    const about = subjectOf(data.filters)
    const [result, available, subject] = await Promise.all([
      source.titles(data.kind, data.filters, region),
      source.services(region),
      about ? find(() => source.subject(about.type, about.id)) : null,
    ])
    return { ...result, available, subject, mine: services }
  })

export const getMoreTitles = createServerFn({ method: 'GET' })
  .validator(z.object({ list, page: pageNumber }))
  .handler(async ({ data: { list, page } }) =>
    (await getSource()).titles(
      list.kind,
      list.filters,
      readSettings().region,
      page,
    ),
  )

export const getTrending = createServerFn({ method: 'GET' }).handler(async () =>
  (await getSource()).trending(),
)

export const searchAll = createServerFn({ method: 'GET' })
  .validator(
    searchFilters.extend({
      q: z.string().trim().min(1).max(100),
      page: pageNumber.optional(),
    }),
  )
  .handler(async ({ data: { page, ...search } }) => {
    const { env } = await import('cloudflare:workers')
    // Almost every search is a new question to TMDB, so the cache does not protect it.
    const { success } = await env.SEARCH.limit({ key: visitor() })
    if (!success) refuse('Too many searches')
    return (await getSource()).search(search, page)
  })

const side = z.object({ kind: z.enum(['film', 'tv', 'person']), id })

export const getHome = createServerFn({ method: 'GET' }).handler(async () => {
  const source = await getSource()
  const { region, services } = readSettings()
  const festival = festivalOn(new Date().toISOString().slice(0, 10))
  // The page stands without any of these.
  const strip = (kind: 'film' | 'tv', filters: Filters) =>
    source.titles(kind, filters, region).catch(() => ({ titles: [] }))
  const [trending, cinemas, onAir, topRated, upcoming, people, mine, festive] =
    await Promise.all([
      source.trending(),
      strip('film', { list: 'in-cinemas' }),
      strip('tv', { list: 'on-air' }),
      strip('film', { list: 'top-rated' }),
      strip('film', { list: 'upcoming' }),
      source.people(1).catch(() => ({ people: [] })),
      services.length > 0 ? strip('film', { services }) : { titles: [] },
      festival ? strip('film', festivalFilters[festival]) : { titles: [] },
    ])
  return {
    trending: trending.slice(0, 3),
    cinemas: cinemas.titles.slice(0, HOME_STRIP),
    onAir: onAir.titles.slice(0, HOME_STRIP),
    topRated: topRated.titles.slice(0, HOME_RANKING),
    upcoming: upcoming.titles.slice(0, HOME_STRIP),
    people: people.people.slice(0, HOME_STRIP),
    mine: mine.titles.slice(0, HOME_STRIP),
    services,
    festival,
    festive: festive.titles.slice(0, HOME_STRIP),
  }
})

const evening = eveningFilters.extend({
  kind: z.enum(['film', 'tv']).optional(),
  minutes: z.number().int().min(1).max(1440),
})
const toFilters = (data: z.output<typeof evening>, services: number[]) => ({
  // Fewer different questions to TMDB, so more of them are answered from the cache.
  minutes: Math.floor(data.minutes / 5) * 5,
  mood: data.mood,
  kind: data.kind,
  services: data.anywhere ? [] : services,
})

/** A person with their films, or a film with its cast, for six degrees. */
export const getStep = createServerFn({ method: 'GET' })
  .validator(z.object({ type: z.enum(['person', 'film']), id }))
  .handler(({ data }) => find((source) => source.step(data)))

/** Films to choose from tonight. The browser picks, because it knows what was seen. */
export const getEvening = createServerFn({ method: 'GET' })
  .validator(evening)
  .handler(async ({ data }) => {
    await limitLookups()
    const { region, services } = readSettings()
    const answer = await (await getSource()).evening(
      toFilters(data, services),
      region,
    )
    return { ...answer, services }
  })

/** Second films for a double bill, by what they share with the first. */
export const getSeconds = createServerFn({ method: 'GET' })
  .validator(evening.extend({ first: id }))
  .handler(async ({ data }) => {
    await limitLookups()
    const { region, services } = readSettings()
    return find((source) =>
      source.seconds(data.first, toFilters(data, services), region),
    )
  })

/** The middle one of the lengths in the first season. */
async function usualLength(source: Source, show: number) {
  try {
    const { episodes } = await source.season(show, 1)
    const lengths = episodes
      .flatMap(({ runtime }) => runtime ?? [])
      .sort((a, b) => a - b)
    return lengths.at(lengths.length >> 1)
  } catch {
    return undefined
  }
}

/** What the evening shows of the films it suggests. */
export const getPicks = createServerFn({ method: 'GET' })
  .validator(
    z.object({
      kind: z.enum(['film', 'tv']),
      ids: z.array(id).min(1).max(FILMS_PER_ROUND),
    }),
  )
  .handler(async ({ data: { kind, ids } }) => {
    await limitLookups()
    const source = await getSource()
    const { region, services } = readSettings()
    const found = await Promise.all(
      ids.map(async (id) => {
        try {
          return await (kind === 'film'
            ? source.film(id, region)
            : source.show(id, region))
        } catch (error) {
          // One that TMDB no longer has must not cost the others.
          if (error instanceof TmdbError && error.code === 'not_found')
            return []
          throw error
        }
      }),
    )
    const films = found.flat()
    // TMDB names only the length of the latest episode, often a long finale.
    const episodes = await Promise.all(
      kind === 'tv' ? films.map(({ id }) => usualLength(source, id)) : [],
    )
    return films.map((film, i) => ({
      id: film.id,
      kind: film.kind,
      title: film.title,
      year: film.year,
      rating: film.rating,
      poster: film.poster,
      backdrop: film.backdrop,
      overview: film.overview,
      /** Of a show, the length of one episode. */
      runtime: episodes[i] ?? film.runtime,
      availability: film.availability,
      /** The visitor's own service, if it is on one. */
      service:
        film.availability?.stream.find(({ id }) => services.includes(id))
          ?.name ?? null,
    }))
  })

/** For lists of answers: one that fails must not cost the others. */
const orFailed = <T>(answer: Promise<T>) =>
  answer.catch((error) => {
    console.error('An answer for the library failed', error)
    return 'failed' as const
  })

/** For the library in the browser: ten requests to TMDB at most. Null when this address has to wait. */
export const getFacts = createServerFn({ method: 'POST' })
  .validator(z.array(title).min(1).max(10))
  .handler(async ({ data }) => {
    if (!(await mayLookUp())) return null
    const source = await getSource()
    const { region } = readSettings()
    return Promise.all(
      data.map(({ kind, id }) => orFailed(source.facts(kind, id, region))),
    )
  })

/** Names, pictures and coming films of people the user follows. Null when this address has to wait. */
export const getFollowed = createServerFn({ method: 'POST' })
  .validator(z.array(id).min(1).max(10))
  .handler(async ({ data }) => {
    if (!(await mayLookUp())) return null
    const source = await getSource()
    return Promise.all(data.map((id) => orFailed(source.followed(id))))
  })

/** For the Letterboxd import: a film for each name and year, or films to choose from. Null when this address has to wait. */
export const matchFilms = createServerFn({ method: 'POST' })
  .validator(
    z
      .array(
        z.object({
          name: z.string().min(1).max(300),
          year: z.number().int().nullable(),
        }),
      )
      .min(1)
      .max(10),
  )
  .handler(async ({ data }) => {
    const { env } = await import('cloudflare:workers')
    const { success } = await env.IMPORT.limit({ key: visitor() })
    if (!success) return null
    const source = await getSource()
    return Promise.all(data.map((film) => source.match(film)))
  })

/** What TMDB recommends after each of these titles. */
export const getNext = createServerFn({ method: 'GET' })
  .validator(z.array(title).min(1).max(SEEDS))
  .handler(async ({ data }) => {
    await limitLookups()
    const source = await getSource()
    return Promise.all(data.map(({ kind, id }) => source.next(kind, id)))
  })

/** Titles like this one, but shorter, newer and so on. */
export const getLike = createServerFn({ method: 'GET' })
  .validator(title.extend({ changes: z.array(z.enum(changeNames)) }))
  .handler(async ({ data: { kind, id, changes } }) => {
    await limitLookups()
    const { region, services } = readSettings()
    const answer = await find((source) =>
      source.like(kind, id, changes, services, region),
    )
    return { ...answer, hasServices: services.length > 0 }
  })

/** Two titles or two people, and what they have in common. */
export const getComparison = createServerFn({ method: 'GET' })
  .validator(z.object({ a: side, b: side.optional() }))
  .handler(({ data: { a, b } }) =>
    find((source) => compare(source, a, b, readSettings().region)),
  )

/** The films of a series with their lengths. */
export const getMarathon = createServerFn({ method: 'GET' })
  .validator(id)
  .handler(async ({ data }) => {
    await limitLookups()
    const source = await getSource()
    const series = await find((source) => source.collection(data))
    const films = series.films.slice(0, MARATHON_FILMS)
    const runtimes = await Promise.all(
      // One unknown length must not cost the whole plan.
      films.map(({ id }) => source.runtime(id).catch(() => null)),
    )
    return {
      ...{ id: series.id, name: series.name, poster: series.poster },
      films: films.map(({ overview, ...film }, i) => ({
        ...film,
        runtime: runtimes[i],
      })),
    }
  })
/** One page may ask TMDB 50 questions. */
const MARATHON_FILMS = 45

/** Series that ask for a long night, by TMDB's numbers. */
export const getMarathonIdeas = createServerFn({ method: 'GET' }).handler(
  async () => {
    const source = await getSource()
    const found = await Promise.allSettled(
      MARATHON_IDEAS.map((id) => source.collection(id)),
    )
    return found.flatMap((answer) => {
      if (answer.status === 'rejected') return []
      const { id, name, poster, films } = answer.value
      return { id, name, poster, count: films.length }
    })
  },
)
const MARATHON_IDEAS = [
  ...[119, 1241, 10, 263, 264, 84, 8091, 2344, 230, 123800],
  ...[131, 404609, 10194, 304, 328],
]

/** The film of the daily puzzle, with what its clues say. */
export const getRiddle = createServerFn({ method: 'GET' })
  .validator(id)
  .handler(async ({ data }) => {
    const film = await find((source) =>
      source.riddle(data, readSettings().region),
    )
    return {
      id: film.id,
      kind: film.kind,
      title: film.title,
      year: film.year,
      rating: film.rating,
      poster: film.poster,
      backdrop: film.backdrop,
      genres: film.genres.map(({ id }) => id),
      runtime: film.runtime,
      countries: film.details.countries,
      maker: film.directors[0] ?? null,
      lead: film.cast[0]?.name ?? null,
    }
  })

/** The visitor's own streaming services, without asking TMDB. */
export const getMyServices = createServerFn({ method: 'GET' }).handler(
  () => readSettings().services,
)

export const getSettings = createServerFn({ method: 'GET' }).handler(
  async () => {
    const source = await getSource()
    const { region, services } = readSettings()
    const [regions, available] = await Promise.all([
      source.regions(),
      source.services(region),
    ])
    return { region, services, regions, available }
  },
)

export const saveSettings = createServerFn({ method: 'POST' })
  .validator(settings)
  .handler(({ data }) => writeSettings(data))

async function find<T>(ask: (source: Source) => Promise<T>) {
  try {
    return await ask(await getSource())
  } catch (error) {
    if (error instanceof TmdbError && error.code === 'not_found') {
      throw notFound()
    }
    throw error
  }
}
