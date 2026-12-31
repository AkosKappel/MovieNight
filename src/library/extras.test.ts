import { expect, test } from 'vitest'

import { puzzleOf } from '@/lib/degrees'
import { filmsOfFollowed, toCalendar, upcoming } from './calendar'
import { statistics, yearsOf } from './statistics'
import type { Library, StoredTitle, Viewing } from './types'

const title = (id: number, more: Partial<StoredTitle> = {}): StoredTitle => ({
  ...{ kind: 'film', id, key: `film-${id}`, title: `Film ${id}` },
  ...{ year: 1994, rating: 7, poster: null, fetchedAt: 1 },
  ...more,
})
const seen = (id: number, ...dates: (string | null)[]) =>
  [
    `film-${id}`,
    dates.map(
      (date, i): Viewing => ({
        ...{ id: `${id}-${i}`, key: `film-${id}`, date, note: '' },
      }),
    ),
  ] as const

const maker = { id: 9, name: 'Ines Halvorsen' }
const library: Library = {
  titles: new Map([
    ['film-1', title(1, { runtime: 100, genres: [18], makers: [maker] })],
    [
      'film-2',
      title(2, { runtime: 90, genres: [18, 35], makers: [maker], year: 2012 }),
    ],
    ['tv-3', title(3, { kind: 'tv', key: 'tv-3', runtime: 50 })],
  ]),
  entries: new Map([
    ['film-1', { key: 'film-1', rating: 9 }],
    ['film-2', { key: 'film-2', rating: 6 }],
  ]),
  viewings: new Map([seen(1, '2024-03-02', '2026-03-09'), seen(2, null)]),
  episodes: new Map([
    ['tv-3', { key: 'tv-3', seasons: { 1: [1, 2], 2: [1] }, updatedAt: '' }],
  ]),
  collections: [],
  people: [],
}

test('adds up everything for all time', () => {
  const all = statistics(library)
  expect(yearsOf(library)).toEqual(['2026', '2024'])
  expect(all).toMatchObject({
    ...{ titles: 2, viewings: 3, episodes: 3, average: 7.5 },
    minutes: 100 + 100 + 90 + 3 * 50,
    makers: [{ ...maker, count: 2 }],
  })
  expect(all.genres).toEqual([
    ['film-18', 2],
    ['film-35', 1],
  ])
  // Years and decades without anything stay visible as gaps.
  expect(all.periods.map(({ count }) => count)).toEqual([1, 0, 1])
  expect(all.decades.map(({ decade }) => decade)).toEqual([1990, 2000, 2010])
})

test('one year has its months and nothing without a date', () => {
  const year = statistics(library, '2026')
  expect(year).toMatchObject({ titles: 1, episodes: 0, minutes: 100 })
  expect(year.periods).toHaveLength(12)
  expect(year.periods[2]).toEqual({ period: '2026-03', count: 1 })
})

test('writes a calendar other programs can read', () => {
  const titles = [
    title(1, {
      date: '2027-02-01',
      title:
        'Ferry; Street, \\ the long way home from the harbour to the lighthouse, žltý kôň',
    }),
    title(2, { date: '2026-01-01' }),
    title(3, { date: '2027-01-15' }),
    title(4, { date: null }),
  ]
  const coming = upcoming(titles, '2026-12-26')
  expect(coming.map(({ id }) => id)).toEqual([3, 1])
  const text = toCalendar(coming, new Date('2026-12-26T18:30:05Z'))
  const lines = text.split('\r\n')
  expect(lines.slice(0, 6)).toEqual([
    ...['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Movie Night//EN'],
    ...['BEGIN:VEVENT', 'UID:film-3@movienight', 'DTSTAMP:20261226T183005Z'],
  ])
  expect(lines).toContain('DTSTART;VALUE=DATE:20270115')
  expect(lines.every((line) => Buffer.byteLength(line) <= 75)).toBe(true)
  expect(text.replaceAll('\r\n ', '')).toContain(
    'SUMMARY:Ferry\\; Street\\, \\\\ the long way home from the harbour to the lighthouse\\, žltý kôň',
  )
})

test('films of followed people come up once, unless the library has them', () => {
  const film = (id: number) => {
    const { key: _, fetchedAt: __, ...listed } = title(id)
    return { ...listed, date: '2027-05-01' }
  }
  const person = (id: number, name: string, ...films: number[]) => ({
    ...{ id, name, photo: null, fetchedAt: 1, followedAt: '' },
    films: films.map(film),
  })
  const saved = { key: 'film-5', watchlistedAt: '2026-12-01' } as const
  const coming = filmsOfFollowed({
    ...library,
    titles: new Map(library.titles).set('film-5', title(5)),
    entries: new Map(library.entries).set('film-5', saved),
    // Film 1 is seen, film 5 is on the watchlist.
    people: [person(7, 'Ilse Marlow', 1, 5, 8), person(9, maker.name, 8, 6)],
  })
  expect(coming.map(({ id, followed }) => [id, followed])).toEqual([
    [8, ['Ilse Marlow', maker.name]],
    [6, [maker.name]],
  ])
})

test('every day has its puzzle, also before the first one', () => {
  expect(puzzleOf('2026-12-27')).not.toEqual(puzzleOf('2026-12-26'))
  expect(puzzleOf('2027-02-24')).toEqual(puzzleOf('2026-12-26'))
  expect(puzzleOf('2026-12-25')).toEqual(puzzleOf('2027-02-23'))
})
