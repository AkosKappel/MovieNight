import { addDays } from '@/lib/calendar'
import type { Stream } from '@/server/tmdb/facts'
import type { Library, StoredTitle } from './types'

const NEW_FOR_DAYS = 21

/** Dates the services that were not there the last time. At the first look none is new. */
export const datedStreams = (
  before: Stream[] | undefined,
  now: Stream[],
  today: string,
): Stream[] =>
  now.map(({ id, name }) => {
    const known = before?.find((stream) => stream.id === id)
    const since = known ? known.since : before && today
    return since ? { id, name, since } : { id, name }
  })

export interface Ready {
  title: StoredTitle
  service: string
  isNew: boolean
}

/** What of the watchlist the user can stream now, the latest arrivals first. */
export function readyToStream(
  library: Library,
  services: number[],
  today: string,
): Ready[] {
  return [...library.entries.values()]
    .filter(({ watchlistedAt }) => watchlistedAt)
    .sort((a, b) =>
      (b.watchlistedAt ?? '').localeCompare(a.watchlistedAt ?? ''),
    )
    .flatMap(({ key }) => {
      const title = library.titles.get(key)
      const mine = (title?.streams ?? [])
        .filter(({ id }) => services.includes(id))
        .sort((a, b) => (b.since ?? '').localeCompare(a.since ?? ''))
      if (!title || mine.length === 0) return []
      const [{ name, since = '' }] = mine
      // Already there on another of the user's services, so nothing changed for them.
      const isNew =
        since > addDays(today, -NEW_FOR_DAYS) &&
        mine.every((stream) => stream.since)
      return { title, service: name, isNew, since }
    })
    .sort(
      (a, b) =>
        Number(b.isNew) - Number(a.isNew) ||
        (a.isNew ? b.since.localeCompare(a.since) : 0),
    )
    .map(({ since: _, ...ready }) => ready)
}
