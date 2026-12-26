import type { Filters } from './browse'
import { addDays } from './calendar'

export type Festival =
  'christmas' | 'newyear' | 'valentine' | 'easter' | 'halloween'

/** First and last day, as month and day. New Year lies on both sides of one. */
const fixed: [Festival, from: string, to: string][] = [
  ['newyear', '01-01', '01-02'],
  ['valentine', '02-07', '02-14'],
  ['halloween', '10-18', '10-31'],
  ['christmas', '12-01', '12-27'],
  ['newyear', '12-28', '12-31'],
]
const DAYS_BEFORE_EASTER = 9

/** What a day such as "2026-12-26" belongs to, if anything. */
export function festivalOn(day: string): Festival | null {
  const date = day.slice(5)
  const found = fixed.find(([, from, to]) => date >= from && date <= to)
  if (found) return found[0]
  const easter = easterOf(Number(day.slice(0, 4)))
  return day >= addDays(easter, -DAYS_BEFORE_EASTER) &&
    day <= addDays(easter, 1)
    ? 'easter'
    : null
}

/** Easter Sunday in the Gregorian calendar, after Meeus, Jones and Butcher. */
export function easterOf(year: number) {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const g = Math.floor((8 * b + 13) / 25)
  const h = (19 * a + b - Math.floor(b / 4) - g + 15) % 30
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7
  const m = Math.floor((a + 11 * h + 19 * l) / 433)
  const month = Math.floor((h + l - 7 * m + 90) / 25)
  const date = (h + l - 7 * m + 33 * month + 19) % 32
  return `${year}-${String(month).padStart(2, '0')}-${String(date).padStart(2, '0')}`
}

/** Numbers of TMDB's keywords and genres. Its list for Easter has hardly any films. */
export const festivalFilters = {
  christmas: { keyword: 207317 },
  newyear: { keyword: 613 },
  valentine: { keyword: 160404 },
  easter: { genre: 10751 },
  halloween: { keyword: 3335 },
} satisfies Record<Festival, Filters>
