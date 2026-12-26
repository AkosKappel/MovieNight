import { z } from 'zod'

import { addDays } from './calendar'
import { minutesBetween } from './evening'

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)
export const pauses = [0, 15, 30, 60]
export const marathonSearch = z.object({
  /** The first day. */
  day: z.iso.date().optional().catch(undefined),
  from: clock.optional().catch(undefined),
  to: clock.optional().catch(undefined),
  pause: z
    .number()
    .refine((value) => pauses.includes(value))
    .optional()
    .catch(undefined),
  /** Films left out. */
  skip: z
    .array(z.number().int().positive())
    .max(60)
    .optional()
    .catch(undefined),
})
export const usualDay = { from: '14:00', to: '23:30', pause: 15 }

export interface Showing<T> {
  film: T
  /** Minutes after the midnight the first day began with. */
  start: number
  end: number
}

const DAY = 24 * 60

/**
 * The films in their order over as many days as they need. A film that is longer
 * than a whole day's time still gets a day of its own.
 */
export function planMarathon<T extends { runtime: number }>(
  films: T[],
  { from, to, pause }: { from: string; to: string; pause: number },
) {
  const first = minutesBetween('00:00', from)
  const room = minutesBetween(from, to) || DAY
  const days: Showing<T>[][] = []
  for (const film of films) {
    const today = days.at(-1)
    const last = today?.at(-1)
    const next = last && last.end + pause
    const end = (days.length - 1) * DAY + first + room
    if (today && next !== undefined && next + film.runtime <= end) {
      today.push({ film, start: next, end: next + film.runtime })
    } else {
      const start = days.length * DAY + first
      days.push([{ film, start, end: start + film.runtime }])
    }
  }
  return days
}

/** The moment as a date whose UTC parts are those on the wall clock. */
export const momentOf = (day: string, minutes: number) =>
  new Date(Date.parse(day) + minutes * 60_000)

/** Today at the weekend, otherwise the next Saturday. */
export function nextWeekend(today: string) {
  const weekday = new Date(today).getUTCDay()
  return weekday === 0 ? today : addDays(today, 6 - weekday)
}
