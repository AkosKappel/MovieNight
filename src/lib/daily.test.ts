import { expect, test } from 'vitest'

import { ofDay } from './daily'
import { easterOf, festivalOn } from './festival'
import { gameOf, marksOf, TRIES } from './guess'

test('gives every day its entry, also before the first one', () => {
  const list = ['a', 'b', 'c']
  expect(ofDay(list, '2026-12-26')).toBe('a')
  expect(ofDay(list, '2026-12-28')).toBe('c')
  expect(ofDay(list, '2026-12-29')).toBe('a')
  expect(ofDay(list, '2026-12-25')).toBe('c')
})

test('uncovers more of the film after every miss', () => {
  const miss = { id: 2, title: 'Low Tide' }
  const start = gameOf(1, [])
  const second = gameOf(1, [miss, {}])
  expect(start).toMatchObject({ found: false, over: false, clues: 0 })
  expect(second.clues).toBe(2)
  expect(second.width).toBeGreaterThan(start.width ?? 0)
  expect(gameOf(1, [miss, { id: 1 }])).toMatchObject({
    ...{ found: true, over: true, width: null },
  })
  expect(gameOf(1, Array(TRIES).fill(miss))).toMatchObject({
    ...{ found: false, over: true, width: null },
  })
  expect(marksOf(1, [miss, {}, { id: 1 }])).toBe('🟥⬜🟩')
})

test('knows Easter', () => {
  expect([2024, 2025, 2026, 2027, 2038].map(easterOf)).toEqual([
    ...['2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28', '2038-04-25'],
  ])
})

test.each([
  ['2026-11-30', null],
  ['2026-12-01', 'christmas'],
  ['2026-12-27', 'christmas'],
  ['2026-12-28', 'newyear'],
  ['2027-01-02', 'newyear'],
  ['2027-01-03', null],
  ['2027-02-14', 'valentine'],
  ['2027-03-18', null],
  ['2027-03-19', 'easter'],
  ['2027-03-29', 'easter'],
  ['2027-03-30', null],
  ['2027-10-31', 'halloween'],
])('%s belongs to %s', (day, festival) => {
  expect(festivalOn(day)).toBe(festival)
})
