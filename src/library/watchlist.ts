import { genres, type Kind } from '@/lib/browse'
import type { StoredTitle } from './types'

export interface WatchlistFilters {
  kind?: Kind
  /** A title must have all of them. */
  genres?: number[]
  /** Streaming services, any of which will do. */
  services?: number[]
}

/** The titles that fit. While its facts are missing, a title has no genre and no service. */
export const narrow = (
  titles: StoredTitle[],
  { kind, genres = [], services }: WatchlistFilters,
) =>
  titles.filter(
    (title) =>
      (!kind || title.kind === kind) &&
      genres.every((id) => title.genres?.includes(id)) &&
      (!services || title.streams?.some(({ id }) => services.includes(id))),
  )

/** Names of the genres among these titles, by number. Films and shows share some of them. */
export const genresAmong = (titles: StoredTitle[]) =>
  new Map(
    titles.flatMap(({ kind, genres: ids = [] }) =>
      ids.flatMap((id): [number, string][] => {
        const name = genres[kind][id]?.()
        return name ? [[id, name]] : []
      }),
    ),
  )
