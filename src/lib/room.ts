import { z } from 'zod'

export const MAX_PEOPLE = 8
export const FILMS_PER_ROUND = 12
export const MAX_NAME = 24
export const MAX_MESSAGE = 1024
export const ROOM_HOURS = 24
/**
 * How often a room is stored before it ends. Eight people need about 200 for a round. All rooms
 * share the free plan's 100,000 rows a day, which one person could else use up.
 */
export const MAX_CHANGES = 4000

/** No vowels, so no words, and nothing that looks like something else. */
export const CODE_LETTERS = 'BCDFGHJKLMNPQRSTVWXZ23456789'
export const CODE_LENGTH = 6
export const roomCode = z
  .string()
  .transform((text) => text.toUpperCase().replace(/[^A-Z0-9]/g, ''))
  .pipe(z.string().regex(new RegExp(`^[${CODE_LETTERS}]{${CODE_LENGTH}}$`)))

export const personName = z.string().trim().min(1).max(MAX_NAME)

export const preferences = z.object({
  services: z.array(z.number().int().positive()).max(50),
  /** When this person has to stop, in milliseconds since 1970. */
  end: z.number().int().positive().nullable(),
  /** Genres this person does not want tonight. */
  vetoes: z.array(z.number().int().positive()).max(30),
})
export type Preferences = z.output<typeof preferences>

/** What a phone may ask for. The room decides what comes of it. */
export const clientMessage = z.discriminatedUnion('type', [
  // The token is the phone's own secret: the same token gets the same seat back.
  z.object({ type: z.literal('join'), name: personName, token: z.uuid() }),
  preferences.extend({ type: z.literal('preferences') }),
  z.object({ type: z.literal('start') }),
  z.object({
    type: z.literal('vote'),
    film: z.number().int().positive(),
    yes: z.boolean(),
  }),
  z.object({ type: z.literal('finish') }),
  z.object({ type: z.literal('again') }),
  z.object({ type: z.literal('leave') }),
])
export type ClientMessage = z.output<typeof clientMessage>

/** Why the room closed the connection for good. */
export const closed = { gone: 4004, full: 4009, flood: 4029 } as const

export type Phase = 'lobby' | 'voting' | 'result'

export interface Result {
  /** Films everyone said yes to; the first is the one for tonight. */
  matches: number[]
  /** Without a match: the films with the most votes. Never in a room of two. */
  closest: { film: number; yes: number }[]
  voters: number
}

/** The room as one person may see it. Other people's votes are never in it. */
export interface Snapshot {
  phase: Phase
  /** Seat of the person who starts the rounds. */
  host: string
  people: {
    seat: string
    name: string
    voted: number
    finished: boolean
    away: boolean
  }[]
  you: Preferences & {
    seat: string
    finished: boolean
    votes: Record<number, boolean>
  }
  together: Preferences
  /** TMDB numbers; each phone loads them in its own language. */
  films: number[]
  result: Result | null
  picking: boolean
  problem: 'no-films' | 'failed' | null
}
