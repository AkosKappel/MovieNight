import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getRequestHeader } from '@tanstack/react-start/server'
import { z } from 'zod'

import { filmFilters, tvFilters } from '@/lib/browse'
import { getSource, type Source } from './source'
import { TmdbError } from './tmdb/client'

const DEFAULT_REGION = 'SK'
const HOME_STRIP = 12
const HOME_RANKING = 10

const id = z.number().int().positive()
const title = z.object({ kind: z.enum(['film', 'tv']), id })

export const getFilm = createServerFn({ method: 'GET' })
  .validator(id)
  .handler(async ({ data }) => {
    const region = requestRegion()
    return { title: await find((source) => source.film(data, region)), region }
  })

export const getShow = createServerFn({ method: 'GET' })
  .validator(id)
  .handler(async ({ data }) => {
    const region = requestRegion()
    return { title: await find((source) => source.show(data, region)), region }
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
  .handler(async ({ data }) =>
    (await getSource()).titles(data.kind, data.filters, requestRegion()),
  )

export const searchAll = createServerFn({ method: 'GET' })
  .validator(z.string().trim().min(1).max(100))
  .handler(async ({ data }) => (await getSource()).search(data))

export const getHome = createServerFn({ method: 'GET' }).handler(async () => {
  const source = await getSource()
  const region = requestRegion()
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

/** Cloudflare adds the visitor's country; XX and T1 mean it is not known. */
function requestRegion() {
  const country = getRequestHeader('cf-ipcountry')
  return country && /^[A-Z]{2}$/.test(country) && country !== 'XX'
    ? country
    : DEFAULT_REGION
}
