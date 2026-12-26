import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { getRequestHeader } from '@tanstack/react-start/server'
import { z } from 'zod'

import { TmdbError } from './tmdb/client'
import { fetchFilm, fetchTrending } from './tmdb/film'

const DEFAULT_REGION = 'SK'

export const getFilm = createServerFn({ method: 'GET' })
  .validator(z.number().int().positive())
  .handler(async ({ data: id }) => {
    const region = requestRegion()
    const token = process.env.TMDB_ACCESS_TOKEN
    if (import.meta.env.DEV && !token) {
      const { sampleFilm } = await import('./sample-films')
      const film = sampleFilm(id)
      if (!film) throw notFound()
      return { film, region }
    }
    try {
      return { film: await fetchFilm(id, region, requireToken(token)), region }
    } catch (error) {
      if (error instanceof TmdbError && error.code === 'not_found') {
        throw notFound()
      }
      throw error
    }
  })

export const getTrending = createServerFn({ method: 'GET' }).handler(
  async () => {
    const token = process.env.TMDB_ACCESS_TOKEN
    if (import.meta.env.DEV && !token) {
      const { sampleTrending } = await import('./sample-films')
      return sampleTrending.slice(0, 3)
    }
    return (await fetchTrending(requireToken(token))).slice(0, 3)
  },
)

function requireToken(token: string | undefined) {
  if (!token) throw new Error('TMDB_ACCESS_TOKEN is not set')
  return token
}

/** Cloudflare adds the visitor's country; XX and T1 mean it is not known. */
function requestRegion() {
  const country = getRequestHeader('cf-ipcountry')
  return country && /^[A-Z]{2}$/.test(country) && country !== 'XX'
    ? country
    : DEFAULT_REGION
}
