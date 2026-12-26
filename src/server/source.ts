import type { Filters, Kind } from '@/lib/browse'
import { fetchCredits, fetchMedia } from './tmdb/extras'
import { fetchCollection, fetchFilm } from './tmdb/film'
import { fetchSearch, fetchTitles, fetchTrending } from './tmdb/lists'
import { fetchPerson } from './tmdb/person'
import { fetchRegions, fetchServices } from './tmdb/services'
import { fetchSeason, fetchShow } from './tmdb/show'

const tmdb = (token: string) => ({
  film: (id: number, region: string) => fetchFilm(id, region, token),
  show: (id: number, region: string) => fetchShow(id, region, token),
  season: (id: number, number: number) => fetchSeason(id, number, token),
  collection: (id: number) => fetchCollection(id, token),
  credits: (kind: Kind, id: number) => fetchCredits(kind, id, token),
  media: (kind: Kind, id: number) => fetchMedia(kind, id, token),
  person: (id: number) => fetchPerson(id, token),
  titles: (kind: Kind, filters: Filters, region: string) =>
    fetchTitles(kind, filters, region, token),
  trending: () => fetchTrending(token),
  services: (region: string) => fetchServices(region, token),
  regions: () => fetchRegions(token),
  search: (query: string) => fetchSearch(query, token),
})

export type Source = ReturnType<typeof tmdb>

/** TMDB, or invented titles in development without a token. */
export async function getSource(): Promise<Source> {
  const token = process.env.TMDB_ACCESS_TOKEN
  if (token) return tmdb(token)
  if (import.meta.env.DEV) return (await import('./samples')).samples
  throw new Error('TMDB_ACCESS_TOKEN is not set')
}
