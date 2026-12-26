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
import { FILMS_PER_ROUND } from '@/lib/room'
import { SEEDS } from '@/library/suggest'
import { readSettings, settings, writeSettings } from './settings'
import { getSource, type Source } from './source'
import { TmdbError } from './tmdb/client'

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
  .handler(async ({ data: { page, ...search } }) =>
    (await getSource()).search(search, page),
  )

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
  minutes: z.number().int().min(1).max(1440),
})
const toFilters = (data: z.output<typeof evening>, services: number[]) => ({
  // Fewer different questions to TMDB, so more of them are answered from the cache.
  minutes: Math.floor(data.minutes / 5) * 5,
  mood: data.mood,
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
    const { region, services } = readSettings()
    const answer = await (await getSource()).evening(
      toFilters(data, services),
      region,
    )
    return { ...answer, hasServices: services.length > 0 }
  })

/** Second films for a double bill, by what they share with the first. */
export const getSeconds = createServerFn({ method: 'GET' })
  .validator(evening.extend({ first: id }))
  .handler(async ({ data }) => {
    const { region, services } = readSettings()
    return find((source) =>
      source.seconds(data.first, toFilters(data, services), region),
    )
  })

/** What the evening shows of the films it suggests. */
export const getPicks = createServerFn({ method: 'GET' })
  .validator(z.array(id).min(1).max(FILMS_PER_ROUND))
  .handler(async ({ data }) => {
    const source = await getSource()
    const { region, services } = readSettings()
    const films = await Promise.all(
      data.map((film) => source.film(film, region)),
    )
    return films.map((film) => ({
      id: film.id,
      kind: film.kind,
      title: film.title,
      year: film.year,
      rating: film.rating,
      poster: film.poster,
      backdrop: film.backdrop,
      overview: film.overview,
      runtime: film.runtime,
      availability: film.availability,
      /** The visitor's own service, if it is on one. */
      service:
        film.availability?.stream.find(({ id }) => services.includes(id))
          ?.name ?? null,
    }))
  })

/** For the library in the browser: ten requests to TMDB at most. */
export const getFacts = createServerFn({ method: 'POST' })
  .validator(z.array(title).min(1).max(10))
  .handler(async ({ data }) => {
    const source = await getSource()
    const { region } = readSettings()
    return Promise.all(
      data.map(({ kind, id }) => source.facts(kind, id, region)),
    )
  })

/** For the Letterboxd import: a film for each name and year, or films to choose from. */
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
    const source = await getSource()
    return Promise.all(data.map((film) => source.match(film)))
  })

/** What TMDB recommends after each of these titles. */
export const getNext = createServerFn({ method: 'GET' })
  .validator(z.array(title).min(1).max(SEEDS))
  .handler(async ({ data }) => {
    const source = await getSource()
    return Promise.all(data.map(({ kind, id }) => source.next(kind, id)))
  })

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
      maker: film.crew[0]?.name ?? null,
      lead: film.cast[0]?.name ?? null,
    }
  })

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
