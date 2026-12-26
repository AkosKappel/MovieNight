import { expect, test } from 'vitest'

import { compare } from '@/server/compare'
import { samples } from '@/server/samples'
import { changeParams, rankByThemes } from '@/server/tmdb/like'
import { areComparable, parseSide } from './compare'
import { episodesThatFit } from './evening'
import { offeredFor, toggled } from './like'
import { momentOf, nextWeekend, planMarathon } from './marathon'

test('fits episodes into an evening', () => {
  expect(episodesThatFit(150, 45)).toBe(3)
  expect(episodesThatFit(40, 45)).toBe(0)
  expect(episodesThatFit(600, 20)).toBe(6)
})

test('spreads a series over days', () => {
  const films = [120, 120, 180, 700, 90].map((runtime, id) => ({ id, runtime }))
  const plan = { from: '14:00', to: '22:00', pause: 15 }
  const days = planMarathon(films, plan)
  expect(days.map((day) => day.map(({ film }) => film.id))).toEqual([
    [0, 1, 2],
    // Longer than a day has room, so it goes on into the night.
    [3],
    [4],
  ])
  const start = 14 * 60
  expect(days[0].map(({ start, end }) => [start, end])).toEqual([
    [start, start + 120],
    [start + 135, start + 255],
    [start + 270, start + 450],
  ])
  expect(days[2][0].start).toBe(2 * 24 * 60 + start)
  expect(planMarathon([], plan)).toEqual([])
  // Past midnight.
  expect(planMarathon(films, { ...plan, from: '20:00', to: '02:00' })[0])
    // Two films and a break; the third would end at 3:30.
    .toHaveLength(2)
})

test('puts a marathon on the calendar', () => {
  expect(momentOf('2026-12-31', 26 * 60).toISOString()).toBe(
    '2027-01-01T02:00:00.000Z',
  )
  expect(nextWeekend('2026-12-26')).toBe('2026-12-26')
  expect(nextWeekend('2026-12-27')).toBe('2026-12-27')
  expect(nextWeekend('2026-12-28')).toBe('2027-01-02')
})

test('turns wishes into a question', () => {
  expect(toggled(['older', 'lighter'], 'newer')).toEqual(['lighter', 'newer'])
  expect(toggled(['newer'], 'newer')).toEqual([])
  expect(offeredFor('tv', 45)).not.toContain('shorter')
  const request = { kind: 'film' as const, services: [8], region: 'SK' }
  const model = { year: 1995, runtime: 170, genres: [80] }
  expect(
    changeParams({ ...request, changes: ['shorter', 'newer', 'mine'] }, model),
  ).toMatchObject({
    'with_runtime.lte': '155',
    'primary_release_date.gte': '1996-01-01',
    with_watch_providers: '8',
  })
  const plain = changeParams({ ...request, changes: [] }, model)
  expect(plain).not.toHaveProperty('with_watch_providers')
  expect(plain).not.toHaveProperty('with_genres')
})

test('ranks by rare themes that are shared', () => {
  const entry = (id: number, genre_ids: number[] = []) => ({
    ...{ id, title: `Film ${id}`, poster_path: null, genre_ids },
    vote_average: 7,
  })
  const ranked = rankByThemes(
    1,
    { year: 1995, runtime: 170, genres: [80, 18] },
    [
      { name: 'murder', total: 2000, results: [entry(2), entry(3)] },
      { name: 'heist', total: 100, results: [entry(3), entry(1), entry(4)] },
      { name: null, total: 9000, results: [entry(5, [80, 18])] },
    ],
  )
  expect(ranked.map(({ entry }) => entry.id)).toEqual([3, 4, 2, 5])
  expect(ranked[0].shared).toEqual(['heist', 'murder'])
})

test('finds what two have in common', async () => {
  const side = parseSide
  expect(areComparable(side('film-1'), side('tv-1'))).toBe(true)
  expect(areComparable(side('film-1'), side('person-1'))).toBe(false)
  expect(areComparable(side('film-1'), side('film-1'))).toBe(false)
  const titles = await compare(samples, side('film-1'), side('film-2'), 'SK')
  expect(titles.sides.map(({ id }) => id)).toEqual([1, 2])
  expect(titles.people?.length).toBeGreaterThan(3)
  expect(titles.titles).toBeNull()
  const people = await compare(
    samples,
    side('person-1'),
    side('person-2'),
    'SK',
  )
  expect(people.titles?.length).toBeGreaterThan(3)
  // A person next to a film: only the first one is shown.
  const mixed = await compare(samples, side('film-1'), side('person-2'), 'SK')
  expect(mixed).toMatchObject({ people: null, titles: null })
  expect(mixed.sides).toHaveLength(1)
})
