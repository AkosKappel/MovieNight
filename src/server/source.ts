import type { Filters, Kind } from '@/lib/browse'
import { getLocale } from '@/paraglide/runtime.js'
import type { Session } from './tmdb/client'
import { fetchCredits, fetchMedia } from './tmdb/extras'
import { fetchCollection, fetchFilm } from './tmdb/film'
import { fetchSearch, fetchTitles, fetchTrending } from './tmdb/lists'
import { fetchPerson } from './tmdb/person'
import { fetchRegions, fetchServices } from './tmdb/services'
import { fetchSeason, fetchShow } from './tmdb/show'

const tmdb = (session: Session) => ({
  film: (id: number, region: string) => fetchFilm(id, region, session),
  show: (id: number, region: string) => fetchShow(id, region, session),
  season: (id: number, number: number) => fetchSeason(id, number, session),
  collection: (id: number) => fetchCollection(id, session),
  credits: (kind: Kind, id: number) => fetchCredits(kind, id, session),
  media: (kind: Kind, id: number) => fetchMedia(kind, id, session),
  person: (id: number) => fetchPerson(id, session),
  titles: (kind: Kind, filters: Filters, region: string) =>
    fetchTitles(kind, filters, region, session),
  trending: () => fetchTrending(session),
  services: (region: string) => fetchServices(region, session),
  regions: () => fetchRegions(session),
  search: (query: string) => fetchSearch(query, session),
})

export type Source = ReturnType<typeof tmdb>

/** TMDB, or invented titles in development without a token. */
export async function getSource(): Promise<Source> {
  const token = process.env.TMDB_ACCESS_TOKEN
  if (token) return tmdb({ token, locale: getLocale() })
  if (import.meta.env.DEV) return (await import('./samples')).samples
  throw new Error('TMDB_ACCESS_TOKEN is not set')
}
