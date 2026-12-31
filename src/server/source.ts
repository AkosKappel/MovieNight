import type { Filters, Kind, Search, SubjectType } from '@/lib/browse'
import type { Change } from '@/lib/like'
import { getLocale } from '@/paraglide/runtime.js'
import type { Session } from './tmdb/client'
import { fetchStep, type StepRef } from './tmdb/degrees'
import { type EveningFilters, fetchEvening, fetchSeconds } from './tmdb/evening'
import { fetchCredits, fetchMedia, fetchReviews } from './tmdb/extras'
import { fetchFacts, matchFilm } from './tmdb/facts'
import {
  fetchCollection,
  fetchFilm,
  fetchNext,
  fetchRuntime,
} from './tmdb/film'
import { fetchLike } from './tmdb/like'
import {
  fetchSearch,
  fetchSubject,
  fetchTitles,
  fetchTrending,
} from './tmdb/lists'
import { fetchFollowed, fetchPeople, fetchPerson } from './tmdb/person'
import { fetchRegions, fetchServices } from './tmdb/services'
import { fetchEpisode, fetchSeason, fetchShow } from './tmdb/show'

const tmdb = (session: Session) => ({
  film: (id: number, region: string) => fetchFilm(id, region, session),
  show: (id: number, region: string) => fetchShow(id, region, session),
  season: (id: number, number: number) => fetchSeason(id, number, session),
  collection: (id: number) => fetchCollection(id, session),
  runtime: (id: number) => fetchRuntime(id, session),
  credits: (kind: Kind, id: number) => fetchCredits(kind, id, session),
  media: (kind: Kind, id: number) => fetchMedia(kind, id, session),
  person: (id: number) => fetchPerson(id, session),
  followed: (id: number) => fetchFollowed(id, session),
  titles: (kind: Kind, filters: Filters, region: string, page?: number) =>
    fetchTitles(kind, filters, region, session, page),
  trending: () => fetchTrending(session),
  services: (region: string) => fetchServices(region, session),
  regions: () => fetchRegions(session),
  search: (search: Search, page = 1) => fetchSearch(search, page, session),
  people: (page: number) => fetchPeople(undefined, page, session),
  episode: (id: number, season: number, number: number) =>
    fetchEpisode(id, season, number, session),
  reviews: (kind: Kind, id: number) => fetchReviews(kind, id, session),
  evening: (filters: EveningFilters, region: string) =>
    fetchEvening(filters, region, session),
  seconds: (first: number, filters: EveningFilters, region: string) =>
    fetchSeconds(first, filters, region, session),
  facts: (kind: Kind, id: number, region: string) =>
    fetchFacts(kind, id, region, session),
  next: (kind: Kind, id: number) => fetchNext(kind, id, session),
  like: (
    kind: Kind,
    id: number,
    changes: Change[],
    services: number[],
    region: string,
  ) => fetchLike({ kind, id, changes, services, region }, session),
  /** The film of the daily puzzle. */
  riddle: (id: number, region: string) => fetchFilm(id, region, session),
  match: (film: { name: string; year: number | null }) =>
    matchFilm(film, session),
  step: (ref: StepRef) => fetchStep(ref, session),
  subject: (type: SubjectType, id: number) => fetchSubject(type, id, session),
})

export type Source = ReturnType<typeof tmdb>

/** TMDB, or invented titles: in the build for the end-to-end tests, and in development without a token. */
export async function getSource(
  locale: Session['locale'] = getLocale(),
): Promise<Source> {
  const isTest = import.meta.env.MODE === 'test'
  const token = process.env.TMDB_ACCESS_TOKEN
  if (token && !isTest) return tmdb({ token, locale })
  if (import.meta.env.DEV || isTest) return (await import('./samples')).samples
  throw new Error('TMDB_ACCESS_TOKEN is not set')
}
