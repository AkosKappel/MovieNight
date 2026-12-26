import { statistics } from './statistics'
import type { Library, StoredTitle } from './types'
import { filmsByCountry } from './world'

const BEST_SHOWN = 5

const mostOf = <T>(items: T[]) =>
  [...Map.groupBy(items, (item) => item)]
    .map(([item, all]) => ({ item, count: all.length }))
    .sort((a, b) => b.count - a.count)
    .at(0)

/** What there is to tell about a year of the diary; null when nothing is dated in it. */
export function yearStory(library: Library, year: number) {
  const viewings = new Map(
    [...library.viewings].flatMap(([key, all]) => {
      const dated = all.filter(({ date }) => date?.startsWith(`${year}-`))
      return dated.length > 0 ? [[key, dated] as const] : []
    }),
  )
  if (viewings.size === 0) return null

  const dates = [...viewings.values()].flat().flatMap(({ date }) => date ?? [])
  const firstSeen = (key: StoredTitle['key']) =>
    viewings
      .get(key)
      ?.map(({ date }) => date ?? '')
      .sort()[0] ?? ''
  const titles = [...viewings.keys()]
    .flatMap((key) => library.titles.get(key) ?? [])
    .sort((a, b) => firstSeen(a.key).localeCompare(firstSeen(b.key)))
  const ratingOf = ({ key }: StoredTitle) => library.entries.get(key)?.rating
  const byRating = titles.toSorted(
    (a, b) => (ratingOf(b) ?? 0) - (ratingOf(a) ?? 0),
  )
  const films = titles.filter(({ kind }) => kind === 'film')
  const byLength = films
    .filter(({ runtime }) => runtime)
    .sort((a, b) => (b.runtime ?? 0) - (a.runtime ?? 0))
  const byYear = titles
    .filter(({ year }) => year)
    .sort((a, b) => (a.year ?? 0) - (b.year ?? 0))
  const month = mostOf(dates.map((date) => date.slice(0, 7)))
  const { genres, makers, minutes } = statistics(library, String(year))
  const [maker] = makers
  return {
    titles,
    viewings: dates.length,
    minutes,
    byLength,
    month: month && {
      ...{ period: month.item, count: month.count },
      titles: titles.filter(({ key }) =>
        viewings.get(key)?.some(({ date }) => date?.startsWith(month.item)),
      ),
    },
    /** From 0 for Sunday. */
    weekday: mostOf(dates.map((date) => new Date(date).getUTCDay()))?.item,
    genres: genres.map(([key]) => key),
    genreTitles: byRating.filter(({ kind, genres: own }) =>
      own?.some((id) => `${kind}-${id}` === genres[0]?.[0]),
    ),
    maker: maker && {
      ...maker,
      titles: byRating.filter(({ makers }) =>
        makers?.some(({ id }) => id === maker.id),
      ),
    },
    best: byRating
      .filter((title) => ratingOf(title))
      .slice(0, BEST_SHOWN)
      .map((title) => ({ title, rating: ratingOf(title) ?? 0 })),
    countries: filmsByCountry({ ...library, viewings }).countries,
    oldest: byYear.at(0),
    newest: byYear.at(-1),
  }
}
export type YearStory = NonNullable<ReturnType<typeof yearStory>>
