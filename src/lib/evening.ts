import { z } from 'zod'

import { moodNames } from './moods'

const DAY_MINUTES = 24 * 60
export const BREAK_MINUTES = 15
/** Shorter evenings have no film to offer. */
export const SHORTEST = 45
export const SHORTEST_EPISODES = 20
export const DEFAULT_LENGTH = 150

const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)

export const eveningFilters = z.object({
  mood: z.enum(moodNames).optional().catch(undefined),
  /** Any service, not only the visitor's own. */
  anywhere: z.literal(true).optional().catch(undefined),
})
export const eveningSearch = eveningFilters.extend({
  from: clock.optional().catch(undefined),
  to: clock.optional().catch(undefined),
  /** Two films, or episodes of a show, instead of one film. */
  plan: z.enum(['double', 'show']).optional().catch(undefined),
  /** Only what is on the watchlist. */
  saved: z.literal(true).optional().catch(undefined),
  /** The film a double bill starts with. */
  first: z.number().int().positive().optional().catch(undefined),
})

const toMinutes = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}
export const toClock = (minutes: number) => {
  const day = ((minutes % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES
  return [Math.floor(day / 60), day % 60]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')
}

/** Minutes between two times of day, also past midnight. */
export const minutesBetween = (from: string, to: string) =>
  (toMinutes(to) - toMinutes(from) + DAY_MINUTES) % DAY_MINUTES

/** The next full five minutes, and time for a usual film. */
export function defaultEvening(now: Date, length = DEFAULT_LENGTH) {
  const start = Math.ceil((now.getHours() * 60 + now.getMinutes()) / 5) * 5
  return { from: toClock(start), to: toClock(start + length) }
}

export const addMinutes = (time: string, minutes: number) =>
  toClock(toMinutes(time) + minutes)

/** Nobody plans more than this for one evening. */
const MOST_EPISODES = 6
export const episodesThatFit = (minutes: number, runtime: number) =>
  Math.min(Math.floor(minutes / runtime), MOST_EPISODES)

/** When each part of a double bill begins, and when it is over. */
export function timetable(from: string, first: number, second: number) {
  const pause = addMinutes(from, first)
  const next = addMinutes(pause, BREAK_MINUTES)
  return { first: from, pause, second: next, end: addMinutes(next, second) }
}
