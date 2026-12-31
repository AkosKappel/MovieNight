import type { ListedTitle } from '@/server/tmdb/shared'
import { hasSeen } from './faces'
import { type Key, keyOf, type Library, type StoredTitle } from './types'

export const SEEDS = 8
export const LIKED = 8
const ENOUGH = 6
/** Weight without a rating: what was seen says more than what is only planned. */
const SEEN = 0.5
const PLANNED = 0.4

export interface Seed {
  title: StoredTitle
  weight: number
  why: 'liked' | 'watched' | 'planned'
}

/** The titles suggestions start from, the latest first. What was rated low is no start. */
export function seedsOf(library: Library): Seed[] {
  const keys = new Set([
    ...library.viewings.keys(),
    ...library.episodes.keys(),
    ...library.entries.keys(),
  ])
  return [...keys]
    .flatMap((key) => {
      const title = library.titles.get(key)
      const { rating, watchlistedAt, favouriteAt } =
        library.entries.get(key) ?? {}
      const seen = hasSeen(library, key)
      if (!title || (!favouriteAt && rating && rating < ENOUGH)) return []
      if (!rating && !seen && !watchlistedAt && !favouriteAt) return []
      const at = [
        library.viewings.get(key)?.[0]?.date,
        library.episodes.get(key)?.updatedAt,
        watchlistedAt,
        favouriteAt,
      ]
      return {
        title,
        // A favourite says as much as the best rating.
        weight: favouriteAt
          ? 1
          : rating
            ? (rating - 4) / 6
            : seen
              ? SEEN
              : PLANNED,
        why:
          favouriteAt || (rating && rating >= LIKED)
            ? ('liked' as const)
            : seen || rating
              ? ('watched' as const)
              : ('planned' as const),
        at:
          at.reduce((a = '', b = '') => ((a ?? '') > (b ?? '') ? a : b)) ?? '',
      }
    })
    .sort((a, b) => b.at.localeCompare(a.at))
    .map(({ at: _, ...seed }, age) => ({
      ...seed,
      // Taste changes: the twentieth title back counts half.
      weight: seed.weight / (1 + age / 20),
    }))
    .toSorted((a, b) => b.weight - a.weight)
    .slice(0, SEEDS)
}

export interface Suggestion {
  title: ListedTitle
  /** The title that speaks for it most. */
  because: StoredTitle
}

/** Joins TMDB's recommendations for each seed: what several lead to comes first. */
export function suggest(
  library: Library,
  seeds: Seed[],
  answers: ListedTitle[][],
  today: string,
): Suggestion[] {
  const found = new Map<
    Key,
    Suggestion & { score: number; strongest: number }
  >()
  for (const [i, { title: because, weight }] of seeds.entries()) {
    const titles = answers[i] ?? []
    for (const [place, title] of titles.entries()) {
      const key = keyOf(title)
      if (isKnown(library, key, today)) continue
      const score =
        weight *
        (1 - place / (2 * titles.length)) *
        ((title.rating ?? ENOUGH) / 10)
      const known = found.get(key)
      if (!known) found.set(key, { title, because, score, strongest: score })
      else {
        known.score += score
        if (score > known.strongest) {
          known.strongest = score
          known.because = because
        }
      }
    }
  }
  // A film with many relatives, such as Batman's, must not fill the list.
  const taken = new Map<Key, number>()
  return [...found.values()]
    .sort((a, b) => b.score - a.score)
    .map((suggestion) => {
      const { key } = suggestion.because
      const before = taken.get(key) ?? 0
      taken.set(key, before + 1)
      return { ...suggestion, score: suggestion.score / (1 + before / 2) }
    })
    .sort((a, b) => b.score - a.score)
    .map(({ title, because }) => ({ title, because }))
}

/** Seen, planned, rated, a favourite, or put off for now. */
export function isKnown(library: Library, key: Key, today: string) {
  const entry = library.entries.get(key)
  return Boolean(
    hasSeen(library, key) ||
      entry?.watchlistedAt ||
      entry?.rating ||
      entry?.favouriteAt ||
      (entry?.hiddenUntil && entry.hiddenUntil > today),
  )
}
