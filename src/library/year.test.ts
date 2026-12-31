import { expect, test } from 'vitest'

import type { Library, StoredTitle } from './types'
import { filmsByCountry } from './world'
import { yearStory } from './year'

const film = (id: number, more: Partial<StoredTitle> = {}): StoredTitle => ({
  ...{ kind: 'film', id, key: `film-${id}`, title: `Film ${id}` },
  ...{ year: 2000 + id, rating: 7, poster: null, fetchedAt: 1 },
  ...more,
})
const library = (
  films: StoredTitle[],
  dates: Record<number, (string | null)[]>,
  ratings: Record<number, number> = {},
): Library => ({
  titles: new Map(films.map((one) => [one.key, one])),
  viewings: new Map(
    Object.entries(dates).map(([id, all]) => [
      `film-${Number(id)}`,
      all.map((date, i) => ({
        ...{ id: `${id}/${i}`, key: `film-${Number(id)}` as const },
        ...{ date, note: '' },
      })),
    ]),
  ),
  entries: new Map(
    Object.entries(ratings).map(([id, rating]) => [
      `film-${Number(id)}`,
      { key: `film-${Number(id)}`, rating },
    ]),
  ),
  episodes: new Map(),
  collections: [],
  people: [],
})

test('counts films by country', () => {
  const mine = library(
    [
      film(1, { countries: ['SK', 'CZ'] }),
      film(2, { countries: ['XC'] }),
      film(3, { countries: ['CZ'] }),
      film(4),
      film(5, { countries: ['JP'] }),
    ],
    { 1: [null], 2: ['2026-01-01'], 3: [null], 4: [null] },
    { 3: 10 },
  )
  const { countries, pending } = filmsByCountry(mine)
  // Czechoslovakia lights up both, and the film rated best stands for a country.
  expect(countries.map(({ code, films }) => [code, films.map(({ id }) => id)]))
    // Film 5 was never seen.
    .toEqual([
      ['CZ', [3, 1, 2]],
      ['SK', [1, 2]],
    ])
  expect(pending).toBe(1)
})

test('tells the story of one year', () => {
  const director = { id: 9, name: 'Ines Halvorsen' }
  const mine = library(
    [
      film(1, { runtime: 90, genres: [18], makers: [director] }),
      film(2, { runtime: 200, genres: [18, 35], makers: [director] }),
      film(3, { runtime: 100, genres: [35], countries: ['SK'] }),
      film(4, { runtime: 100, genres: [27] }),
    ],
    {
      1: ['2026-03-07', '2025-03-01'],
      // Twice, both on a Saturday.
      2: ['2026-03-14', '2026-10-31'],
      3: ['2026-01-05'],
      4: ['2025-12-31', null],
    },
    { 1: 8, 3: 9, 4: 10 },
  )
  const story = yearStory(mine, 2026)
  const ids = (titles?: StoredTitle[]) => titles?.map(({ id }) => id)
  expect(ids(story?.titles)).toEqual([3, 1, 2])
  expect(story).toMatchObject({
    ...{ viewings: 4, minutes: 90 + 2 * 200 + 100, weekday: 6 },
    month: { period: '2026-03', count: 2 },
    maker: { name: 'Ines Halvorsen', count: 2 },
    oldest: { id: 1 },
    newest: { id: 3 },
  })
  expect(ids(story?.month?.titles)).toEqual([1, 2])
  expect(ids(story?.byLength)).toEqual([2, 3, 1])
  expect(story?.best.map(({ rating }) => rating)).toEqual([9, 8])
  expect(yearStory(mine, 2024)).toBeNull()
})
