import type { Library } from './types'

/** Someone counts as a favourite after this many titles. */
const MAKER_TITLES = 2
const MAKERS_SHOWN = 10

const count = <T>(items: T[]) =>
  [...Map.groupBy(items, (item) => item)].map(
    ([item, all]) => [item, all.length] as const,
  )

/** The years with a dated viewing, the latest first. */
export const yearsOf = ({ viewings }: Library) =>
  [
    ...new Set(
      [...viewings.values()]
        .flat()
        .flatMap(({ date }) => date?.slice(0, 4) ?? []),
    ),
  ]
    .sort()
    .reverse()

/** What the diary adds up to, for one year or for all time. */
export function statistics(library: Library, year?: string) {
  const viewings = [...library.viewings.values()]
    .flat()
    .filter(({ date }) => !year || date?.startsWith(year))
  const keys = [...new Set(viewings.map(({ key }) => key))]
  const titles = keys.flatMap((key) => library.titles.get(key) ?? [])
  const ratings = keys.flatMap((key) => library.entries.get(key)?.rating ?? [])

  const filmMinutes = viewings.reduce((sum, { key }) => {
    const title = library.titles.get(key)
    return sum + (title?.kind === 'film' ? (title.runtime ?? 0) : 0)
  }, 0)
  // Episodes are kept without a date, so they only count for all time.
  const seen = year ? [] : [...library.episodes.values()]
  const episodes = seen.map(({ key, seasons }) => ({
    number: Object.values(seasons).flat().length,
    runtime: library.titles.get(key)?.runtime ?? 0,
  }))

  const first = Math.min(...yearsOf(library).map(Number))
  const last = Math.max(...yearsOf(library).map(Number))
  const dates = viewings.flatMap(({ date }) => date ?? [])
  const periods = year
    ? Array.from(
        { length: 12 },
        (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`,
      )
    : Array.from({ length: Math.max(0, last - first + 1) }, (_, i) =>
        String(first + i),
      )
  const decades = titles.flatMap(({ year }) =>
    year ? Math.floor(year / 10) * 10 : [],
  )
  const makers = Map.groupBy(
    titles.flatMap(({ makers = [] }) => makers),
    ({ id }) => id,
  )
  return {
    viewings: viewings.length,
    titles: titles.length,
    episodes: episodes.reduce((sum, { number }) => sum + number, 0),
    minutes:
      filmMinutes +
      episodes.reduce((sum, { number, runtime }) => sum + number * runtime, 0),
    average:
      ratings.length > 0
        ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
        : null,
    periods: periods.map((period) => ({
      period,
      count: dates.filter((date) => date.startsWith(period)).length,
    })),
    ratings: Array.from({ length: 10 }, (_, i) => ({
      rating: i + 1,
      count: ratings.filter((rating) => rating === i + 1).length,
    })),
    /** By kind, because films and shows have different genres. */
    genres: count(
      titles.flatMap(({ kind, genres = [] }) =>
        genres.map((genre) => `${kind}-${genre}` as const),
      ),
    ).sort(([, a], [, b]) => b - a),
    decades:
      decades.length > 0
        ? Array.from(
            { length: (Math.max(...decades) - Math.min(...decades)) / 10 + 1 },
            (_, i) => {
              const decade = Math.min(...decades) + i * 10
              return {
                decade,
                count: decades.filter((one) => one === decade).length,
              }
            },
          )
        : [],
    makers: [...makers.values()]
      .filter((all) => all.length >= MAKER_TITLES)
      .sort((a, b) => b.length - a.length)
      .slice(0, MAKERS_SHOWN)
      .map((all) => ({ ...all[0], count: all.length })),
  }
}
