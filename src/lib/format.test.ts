import { expect, test } from 'vitest'

import { ageAt, formatEnd, formatRegion, formatRuntime } from './format'

test('runtime', () => {
  expect(formatRuntime(108)).toBe('1 h 48 min')
  expect(formatRuntime(120)).toBe('2 h')
  expect(formatRuntime(45)).toBe('45 min')
})

test('end time, past midnight included', () => {
  expect(formatEnd(new Date(2026, 0, 1, 20, 30), 108)).toBe('22:18')
  expect(formatEnd(new Date(2026, 0, 1, 23, 0), 90)).toBe('00:30')
})

test('region in a sentence', () => {
  expect(formatRegion('SK')).toBe('Slovakia')
  expect(formatRegion('US')).toBe('the United States')
})

test('counts an age by days, whatever the time zone', () => {
  expect(ageAt('1950-12-28', '2026-12-27')).toBe(75)
  expect(ageAt('1950-12-28', '2026-12-28')).toBe(76)
})
