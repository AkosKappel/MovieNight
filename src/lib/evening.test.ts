import { expect, test } from 'vitest'

import { type Candidate, eveningParams } from '@/server/tmdb/evening'
import { defaultEvening, minutesBetween, timetable } from './evening'
import { fitsMood } from './moods'
import { pickOne, pickThree } from './picker'

const film = (id: number, more: Partial<Candidate> = {}): Candidate => ({
  ...{ kind: 'film', id, title: `Film ${id}`, year: 1990, poster: null },
  ...{ rating: 7, votes: 5000, genres: [18] },
  ...more,
})

test('an evening can go past midnight', () => {
  expect(minutesBetween('21:30', '00:15')).toBe(165)
  expect(defaultEvening(new Date(2026, 11, 26, 22, 48))).toEqual({
    from: '22:50',
    to: '01:20',
  })
  expect(timetable('20:00', 108, 107)).toEqual({
    ...{ first: '20:00', pause: '21:48' },
    ...{ second: '22:03', end: '23:50' },
  })
})

const pool = [
  film(1, { rating: 8.5 }),
  film(2, { rating: 8.4, genres: [35], year: 1960 }),
  film(3, { year: 2026, genres: [28] }),
  film(4, { year: 2026, genres: [18] }),
  film(5, { votes: 400, genres: [99], year: 2010 }),
  film(6, { votes: 300, genres: [18], year: 1991 }),
]
const options = { seed: 7, thisYear: 2026 }

test('gives three different films for three reasons', () => {
  for (let seed = 0; seed < 30; seed++) {
    const [loved, recent, gem] = pickThree(pool, { ...options, seed })
    expect([1, 2]).toContain(loved.film.id)
    expect([3, 4]).toContain(recent.film.id)
    expect([5, 6]).toContain(gem.film.id)
  }
  expect(pickThree(pool, options)).toEqual(pickThree(pool, options))
})

test('leaves out what was seen and prefers what is wanted', () => {
  const picks = pickThree(pool, {
    ...options,
    skip: new Set([1, 3]),
    wanted: new Set([6]),
  })
  expect(picks.map(({ film }) => film.id)).toEqual([2, 4, 6])
  expect(pickThree([film(1)], options)).toHaveLength(1)
  expect(
    pickOne(pool, 'gem', [], {
      ...options,
      skip: new Set(pool.map(({ id }) => id)),
    }),
  ).toBeUndefined()
})

test('a mood wants one of its genres and none of the others', () => {
  expect(fitsMood([35, 10749], 'laugh')).toBe(true)
  expect(fitsMood([35, 27], 'laugh')).toBe(false)
  expect(fitsMood([18], 'laugh')).toBe(false)
  expect(fitsMood([], undefined)).toBe(true)
})

test('asks for films on the chosen services, or anywhere at home', () => {
  const evening = { minutes: 150, mood: 'scared' as const }
  expect(eveningParams({ ...evening, services: [8, 337] }, 'SK')).toMatchObject(
    {
      ...{ 'with_runtime.lte': '150', with_genres: '27', watch_region: 'SK' },
      with_watch_providers: '8|337',
      with_watch_monetization_types: 'flatrate|free|ads',
    },
  )
  expect(eveningParams({ ...evening, services: [] }, 'SK')).toMatchObject({
    with_watch_monetization_types: 'flatrate|free|ads|rent|buy',
  })
})
