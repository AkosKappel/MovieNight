import { expect, test } from 'vitest'

import { awaited, undated } from './calendar'
import { seenWith } from './faces'
import { datedStreams, readyToStream } from './streams'
import { seedsOf, suggest } from './suggest'
import type { Entry, Library, StoredTitle } from './types'

const title = (id: number, more: Partial<StoredTitle> = {}): StoredTitle => ({
  ...{ kind: 'film', id, key: `film-${id}`, title: `Film ${id}` },
  ...{ year: 1994, rating: 7, poster: null, fetchedAt: 1 },
  ...more,
})
const library = (
  titles: StoredTitle[],
  seen: Record<number, string>,
  entries: Omit<Entry, 'key'>[] = [],
): Library => ({
  titles: new Map(titles.map((one) => [one.key, one])),
  viewings: new Map(
    Object.entries(seen).map(([id, date]) => [
      `film-${Number(id)}`,
      [{ id, key: `film-${Number(id)}`, date, note: '' }],
    ]),
  ),
  // The entries belong to the titles in the same order.
  entries: new Map(
    entries.flatMap((entry, i) => {
      const { key } = titles[i]
      return Object.keys(entry).length > 0 ? [[key, { key, ...entry }]] : []
    }),
  ),
  episodes: new Map(),
  collections: [],
  people: [],
})

test('knows where a face was seen before', () => {
  const mine = library(
    [
      title(1, { cast: [7, 8], makers: [{ id: 9, name: 'Ines Halvorsen' }] }),
      title(2, { cast: [8, 7] }),
      title(3, { cast: [7] }),
    ],
    { 1: '2026-01-01', 2: '2026-01-02' },
  )
  const ids = (person: number, except?: StoredTitle['key']) =>
    seenWith(mine, person, except).map(({ id }) => id)
  // The larger part first, and only what was seen.
  expect(ids(7)).toEqual([1, 2])
  expect(ids(8)).toEqual([2, 1])
  expect(ids(7, 'film-1')).toEqual([2])
  expect(ids(9)).toEqual([1])
  expect(ids(10)).toEqual([])
})

test('notices when a title comes to a service', () => {
  const [a, b] = [
    { id: 1, name: 'Filmhaus' },
    { id: 2, name: 'Lumen' },
  ]
  expect(datedStreams(undefined, [a], '2026-12-26')).toEqual([a])
  const later = datedStreams([a], [a, b], '2026-12-26')
  expect(later).toEqual([a, { ...b, since: '2026-12-26' }])
  expect(datedStreams(later, [b], '2027-01-05')).toEqual([
    { ...b, since: '2026-12-26' },
  ])
  // Was gone for a while, so it is new again.
  expect(datedStreams([], [a], '2027-01-05')).toEqual([
    { ...a, since: '2027-01-05' },
  ])
})

test('puts new arrivals on the user’s services first', () => {
  const watchlistedAt = '2026-12-01T00:00:00.000Z'
  const mine = library(
    [
      title(1, { streams: [{ id: 1, name: 'Filmhaus' }] }),
      title(2, { streams: [{ id: 2, name: 'Lumen', since: '2026-12-20' }] }),
      title(3, { streams: [{ id: 3, name: 'Elsewhere' }] }),
      title(4, {
        streams: [
          { id: 1, name: 'Filmhaus' },
          { id: 2, name: 'Lumen', since: '2026-12-22' },
        ],
      }),
      title(5, { streams: [{ id: 1, name: 'Filmhaus' }] }),
    ],
    {},
    [...Array.from({ length: 4 }, () => ({ watchlistedAt })), {}],
  )
  const ready = readyToStream(mine, [1, 2], '2026-12-26')
  expect(ready.map(({ title, isNew }) => [title.id, isNew])).toEqual([
    ...[[2, true] as const, [1, false] as const, [4, false] as const],
  ])
  expect(readyToStream(mine, [2], '2027-02-01')[0].isNew).toBe(false)
  expect(readyToStream(mine, [], '2026-12-26')).toEqual([])
})

test('suggests what the best liked titles lead to', () => {
  const mine = library(
    [title(1), title(2), title(3), title(4)],
    { 1: '2026-12-01', 2: '2026-12-02', 3: '2026-12-03' },
    [
      { rating: 10 },
      {},
      { rating: 3 },
      { watchlistedAt: '2026-12-04T00:00:00.000Z' },
    ],
  )
  const seeds = seedsOf(mine)
  expect(seeds.map(({ title, why }) => [title.id, why])).toEqual([
    [1, 'liked'],
    [2, 'watched'],
    [4, 'planned'],
  ])
  const answers = [
    [title(10), title(11), title(2)],
    [title(12), title(11)],
    [title(13), title(1)],
  ]
  const found = suggest(mine, seeds, answers, '2026-12-26')
  // Two titles lead to the eleventh; what the user knows is left out.
  expect(found.map(({ title }) => title.id)).toEqual([11, 10, 12, 13])
  expect(found[0].because.id).toBe(1)
})

test('a favourite counts most, whatever its rating', () => {
  const favouriteAt = '2026-12-05T00:00:00.000Z'
  const mine = library([title(1), title(2), title(3)], {}, [
    { rating: 9 },
    { rating: 4, favouriteAt },
    { favouriteAt },
  ])
  const seeds = seedsOf(mine)
  expect(seeds.map(({ title }) => title.id)).toEqual([2, 3, 1])
  expect(seeds.every(({ why }) => why === 'liked')).toBe(true)
  // It is known already, so it is not suggested.
  expect(suggest(mine, seeds, [[title(3)]], '2026-12-26')).toEqual([])
})

test('waits for the watchlist and for shows without a date', () => {
  const watchlistedAt = '2026-12-01T00:00:00.000Z'
  const mine = library(
    [
      title(1, { year: null, date: null }),
      title(2, { date: '2027-01-08' }),
      title(3, { year: null, date: null }),
      title(4, { date: null }),
    ],
    {},
    [{ watchlistedAt }, { watchlistedAt }, {}, { watchlistedAt }],
  )
  const waiting = awaited(mine)
  expect(waiting.map(({ id }) => id)).toEqual([1, 2, 4])
  expect(undated(waiting).map(({ id }) => id)).toEqual([1])
})
