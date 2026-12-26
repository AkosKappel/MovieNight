import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

import {
  filmFilters,
  MAX_PAGES,
  searchFilters,
  subjectOf,
  tvFilters,
} from '@/lib/browse'
import { eveningFilters } from '@/lib/evening'
import { FILMS_PER_ROUND } from '@/lib/room'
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
  .validator(z.number().int().min(1).max(MAX_PAGES))
  .handler(async ({ data: pages }) => {
    const source = await getSource()
    const answers = await Promise.all(
      Array.from({ length: pages }, (_, i) => source.people(i + 1)),
    )
    const people = answers.flatMap((answer) => answer.people)
    return {
      // Someone can move to the next page between two requests.
      people: [...new Map(people.map((one) => [one.id, one])).values()],
      hasMore: pages < MAX_PAGES && answers[pages - 1].hasMore,
    }
  })

export const getTitles = createServerFn({ method: 'GET' })
  .validator(
    z.discriminatedUnion('kind', [
      z.object({ kind: z.literal('film'), filters: filmFilters }),
      z.object({ kind: z.literal('tv'), filters: tvFilters }),
    ]),
  )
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

export const searchAll = createServerFn({ method: 'GET' })
  .validator(searchFilters.extend({ q: z.string().trim().min(1).max(100) }))
  .handler(async ({ data }) => (await getSource()).search(data))

export const getHome = createServerFn({ method: 'GET' }).handler(async () => {
  const source = await getSource()
  const { region, services } = readSettings()
  const [trending, cinemas, onAir, topRated, upcoming, people, mine] =
    await Promise.all([
      source.trending(),
      source.titles('film', { list: 'in-cinemas' }, region),
      source.titles('tv', { list: 'on-air' }, region),
      source.titles('film', { list: 'top-rated' }, region),
      source.titles('film', { list: 'upcoming' }, region),
      source.people(1),
      services.length > 0
        ? source.titles('film', { services }, region)
        : { titles: [] },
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

/** Titles like one the visitor liked. */
export const getSimilar = createServerFn({ method: 'GET' })
  .validator(title)
  .handler(async ({ data: { kind, id } }) => {
    const { region } = readSettings()
    const { similar } =
      kind === 'film'
        ? await find((source) => source.film(id, region))
        : await find((source) => source.show(id, region))
    return similar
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
