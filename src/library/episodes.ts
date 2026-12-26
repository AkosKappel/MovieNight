import type { SeenEpisodes, StoredTitle } from './types'

type Shape = Pick<StoredTitle, 'seasons' | 'lastAired'>

/** How many episodes of a season have been shown so far. */
export function airedIn(
  { number, episodes }: { number: number; episodes: number },
  lastAired: Shape['lastAired'],
) {
  if (!lastAired || number < lastAired.season) return episodes
  return number > lastAired.season ? 0 : Math.min(lastAired.number, episodes)
}

/** What is seen of what has been shown, and the episode to go on with. Specials do not count. */
export function progressOf(show: Shape, seen: SeenEpisodes | undefined) {
  const seasons = (show.seasons ?? []).toSorted((a, b) => a.number - b.number)
  const aired = seasons.flatMap((season) =>
    Array.from({ length: airedIn(season, show.lastAired) }, (_, i) => ({
      season: season.number,
      number: i + 1,
    })),
  )
  const isSeen = ({ season, number }: (typeof aired)[number]) =>
    seen?.seasons[season]?.includes(number) ?? false
  const furthest = aired.findLastIndex(isSeen)
  return {
    aired: aired.length,
    seen: aired.filter(isSeen).length,
    next: aired[furthest + 1] ?? null,
  }
}
