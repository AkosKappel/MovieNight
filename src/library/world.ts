import type { Library, StoredTitle } from './types'

/** Countries that are gone light up where their films were mostly made. */
const successors: Record<string, string[]> = {
  XC: ['CZ', 'SK'],
  SU: ['RU'],
  YU: ['RS'],
  CS: ['RS'],
  XG: ['DE'],
}

/** The films seen by the countries they come from, the most and then the best first. */
export function filmsByCountry(library: Library) {
  const ratingOf = ({ key, rating }: StoredTitle) =>
    // What the user thinks of a film counts more than what everyone does.
    (library.entries.get(key)?.rating ?? 0) * 10 + (rating ?? 0)
  const films = [...library.viewings.keys()]
    .flatMap((key) => library.titles.get(key) ?? [])
    .filter(({ kind }) => kind === 'film')
    .sort((a, b) => ratingOf(b) - ratingOf(a))
  const found = new Map<string, StoredTitle[]>()
  for (const film of films) {
    const codes = (film.countries ?? []).flatMap(
      (code) => successors[code] ?? code,
    )
    for (const code of new Set(codes)) {
      found.set(code, [...(found.get(code) ?? []), film])
    }
  }
  return {
    countries: [...found]
      .map(([code, films]) => ({ code, films }))
      .sort((a, b) => b.films.length - a.films.length),
    /** Films whose facts have not arrived yet. */
    pending: films.filter(({ countries }) => !countries).length,
  }
}
