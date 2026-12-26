import { expect, test } from 'vitest'

import { addDays, addMonths, weeksAround } from './calendar'

test('counts days and months across the ends of a year', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  expect(addMonths('2026-12-26', 1)).toBe('2027-01-26')
  expect(addMonths('2027-01-15', -1)).toBe('2026-12-15')
  expect(addMonths('2028-02-29', -12)).toBe('2027-02-28')
  expect(addMonths('2027-03-31', -1)).toBe('2027-02-28')
})

test('starts the weeks of a month on Monday', () => {
  const weeks = weeksAround('2027-01-08')
  expect(weeks[0][0]).toBe('2026-12-28')
  expect(weeks[0][4]).toBe('2027-01-01')
  expect(weeks[5][6]).toBe('2027-02-07')
  // February 2027 begins on a Monday.
  expect(weeksAround('2027-02-10')[0][0]).toBe('2027-02-01')
})
