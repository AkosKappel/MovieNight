import { expect, test } from 'vitest'

import type { StoredTitle } from './types'
import { genresAmong, narrow } from './watchlist'

const title = (id: number, more: Partial<StoredTitle> = {}): StoredTitle => ({
  ...{ kind: 'film', id, key: `film-${id}`, title: `Title ${id}` },
  ...{ year: 1994, rating: 7, poster: null, fetchedAt: 1 },
  ...more,
})
const lumen = { id: 2, name: 'Lumen' }
const titles = [
  title(1, { genres: [35, 27], streams: [lumen] }),
  title(2, { genres: [35], streams: [{ id: 5, name: 'Elsewhere' }] }),
  title(3, { kind: 'tv', key: 'tv-3', genres: [35], streams: [lumen] }),
  // Just saved: its facts are on their way.
  title(4),
]
const found = (filters: Parameters<typeof narrow>[1]) =>
  narrow(titles, filters).map(({ id }) => id)

test('narrows the watchlist by kind, genres and services', () => {
  expect(found({})).toEqual([1, 2, 3, 4])
  expect(found({ genres: [35] })).toEqual([1, 2, 3])
  expect(found({ genres: [35, 27] })).toEqual([1])
  // Any of the services, all of the rest.
  expect(found({ services: [2, 9] })).toEqual([1, 3])
  expect(found({ kind: 'tv', genres: [35], services: [2] })).toEqual([3])
})

test('offers only genres that are there', () => {
  expect([...genresAmong(titles).keys()]).toEqual([35, 27])
})
