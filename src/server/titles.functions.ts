import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'

import { filmFilters, tvFilters } from '@/lib/browse'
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
    const [result, available] = await Promise.all([
      source.titles(data.kind, data.filters, region),
      source.services(region),
    ])
    return { ...result, available, mine: services }
  })

export const searchAll = createServerFn({ method: 'GET' })
  .validator(z.string().trim().min(1).max(100))
  .handler(async ({ data }) => (await getSource()).search(data))

export const getHome = createServerFn({ method: 'GET' }).handler(async () => {
  const source = await getSource()
  const { region } = readSettings()
  const [trending, cinemas, onAir, topRated] = await Promise.all([
    source.trending(),
    source.titles('film', { list: 'in-cinemas' }, region),
    source.titles('tv', { list: 'on-air' }, region),
    source.titles('film', { list: 'top-rated' }, region),
  ])
  return {
    trending: trending.slice(0, 3),
    cinemas: cinemas.titles.slice(0, HOME_STRIP),
    onAir: onAir.titles.slice(0, HOME_STRIP),
    topRated: topRated.titles.slice(0, HOME_RANKING),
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
