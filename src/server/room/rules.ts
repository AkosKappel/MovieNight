import { pickThree } from '@/lib/picker'
import {
  type ClientMessage,
  FILMS_PER_ROUND,
  MAX_CHANGES,
  MAX_PEOPLE,
  type Phase,
  type Preferences,
  type Result,
  type Snapshot,
} from '@/lib/room'
import type { Candidate } from '../tmdb/evening'

const MINUTE = 60_000
/** Someone away for longer holds nobody up. */
export const PATIENCE = 2 * MINUTE
const LONGEST_EVENING = 240
const FEWEST_FILMS = 3
const CLOSEST_SHOWN = 3

interface Person extends Preferences {
  seat: string
  token: string
  name: string
  votes: Record<number, boolean>
  finished: boolean
  /** When the last connection ended, or null while there is one. */
  awaySince: number | null
}

export interface RoomState {
  region: string
  expires: number
  phase: Phase
  /** In the order they joined. */
  people: Person[]
  films: number[]
  /** Films from earlier rounds, not offered again. */
  shown: number[]
  result: Result | null
  problem: Snapshot['problem']
  /** How often the room was stored. */
  changes?: number
}

export const newRoom = (region: string, expires: number): RoomState => ({
  ...{ region, expires, phase: 'lobby', people: [], films: [], shown: [] },
  ...{ result: null, problem: null },
})

const isGone = ({ awaySince }: Person, now: number) =>
  awaySince !== null && now - awaySince >= PATIENCE

/** The first to join who is still here. */
export const hostOf = ({ people }: RoomState, now: number) =>
  (people.find((person) => !isGone(person, now)) ?? people[0])?.seat ?? ''

/** Gives the person a seat, or the one they had. Undefined when the room is full. */
export function join(
  state: RoomState,
  { name, token }: { name: string; token: string },
  now: number,
): [RoomState, seat: string] | undefined {
  const known = state.people.find((person) => person.token === token)
  if (known) {
    const back = { ...known, name, awaySince: null }
    return [replace(state, back), known.seat]
  }
  const people =
    state.people.length >= MAX_PEOPLE && state.phase === 'lobby'
      ? state.people.filter((person) => !isGone(person, now))
      : state.people
  if (people.length >= MAX_PEOPLE) return undefined
  const seat = crypto.randomUUID()
  const person = {
    ...{ seat, token, name, votes: {}, finished: false, awaySince: null },
    ...{ services: [], end: null, vetoes: [] },
  }
  return [{ ...state, people: [...people, person] }, seat]
}

/** Everything a person may do except joining and starting, which the room object handles. */
export function act(
  state: RoomState,
  seat: string,
  message: Exclude<ClientMessage, { type: 'join' | 'start' }>,
  now: number,
): RoomState {
  const person = state.people.find((one) => one.seat === seat)
  if (!person) return state
  switch (message.type) {
    case 'preferences': {
      if (state.phase !== 'lobby') return state
      const { services, end, vetoes } = message
      return {
        ...replace(state, { ...person, services, end, vetoes }),
        problem: null,
      }
    }
    case 'vote': {
      const { film, yes } = message
      if (
        state.phase !== 'voting' ||
        person.finished ||
        !state.films.includes(film)
      ) {
        return state
      }
      const votes = { ...person.votes, [film]: yes }
      return replace(state, { ...person, votes })
    }
    case 'finish': {
      const complete = state.films.every((film) => film in person.votes)
      return state.phase === 'voting' && complete
        ? settle(replace(state, { ...person, finished: true }), now)
        : state
    }
    case 'again':
      // Also during a vote, for when someone will not finish it.
      return state.phase !== 'lobby' && hostOf(state, now) === seat
        ? { ...state, phase: 'lobby', films: [], result: null }
        : state
    case 'leave': {
      const people = state.people.filter((one) => one !== person)
      return settle({ ...state, people }, now)
    }
  }
}

const replace = (state: RoomState, person: Person): RoomState => ({
  ...state,
  people: state.people.map((one) => (one.seat === person.seat ? person : one)),
})

export const setAway = (state: RoomState, seat: string, since: number) => ({
  ...state,
  people: state.people.map((person) =>
    person.seat === seat ? { ...person, awaySince: since } : person,
  ),
})

/** Ends the vote when everyone who is still here has finished. */
export function settle(state: RoomState, now: number): RoomState {
  if (state.phase !== 'voting') return state
  const voters = state.people.filter(({ finished }) => finished)
  // One person's votes alone would not be a result, and not a secret.
  if (voters.length < 2) return state
  if (state.people.some((one) => !one.finished && !isGone(one, now))) {
    return state
  }
  const counts = state.films.map((film) => ({
    film,
    yes: voters.filter(({ votes }) => votes[film]).length,
  }))
  const matches = counts
    .filter(({ yes }) => yes === voters.length)
    .map(({ film }) => film)
  // Of two people, one yes tells each what the other said.
  const closest =
    matches.length > 0 || voters.length === 2
      ? []
      : counts
          .filter(({ yes }) => yes > 1)
          .sort((a, b) => b.yes - a.yes)
          .slice(0, CLOSEST_SHOWN)
  return {
    ...state,
    phase: 'result',
    result: { matches, closest, voters: voters.length },
  }
}

/** One evening out of everyone's wishes. */
export function combine(people: Preferences[]): Preferences {
  const ends = people.flatMap(({ end }) => end ?? [])
  return {
    end: ends.length > 0 ? Math.min(...ends) : null,
    // They watch together, so a service one of them has is enough.
    services: [...new Set(people.flatMap(({ services }) => services))],
    vetoes: [...new Set(people.flatMap(({ vetoes }) => vetoes))],
  }
}

/** Minutes for a film, in steps of five so that TMDB is asked fewer different questions. */
export const minutesLeft = (end: number | null, now: number) =>
  end === null
    ? LONGEST_EVENING
    : Math.min(
        LONGEST_EVENING,
        Math.max(0, Math.floor((end - now) / MINUTE / 5) * 5),
      )

/** A varied dozen, without films from earlier rounds while there are others. */
export function chooseFilms(
  pool: Candidate[],
  shown: number[],
  seed: number,
  thisYear: number,
) {
  const films: number[] = []
  while (films.length < FILMS_PER_ROUND) {
    const picks = pickThree(pool, {
      ...{ seed: seed + films.length, thisYear },
      skip: new Set([...shown, ...films]),
    })
    if (picks.length === 0) break
    films.push(...picks.map(({ film }) => film.id))
  }
  return films.slice(0, FILMS_PER_ROUND)
}

export function startVote(
  state: RoomState,
  pool: Candidate[],
  seed: number,
  thisYear: number,
): RoomState {
  let { shown } = state
  let films = chooseFilms(pool, shown, seed, thisYear)
  if (films.length < FEWEST_FILMS && shown.length > 0) {
    shown = []
    films = chooseFilms(pool, shown, seed, thisYear)
  }
  if (films.length < FEWEST_FILMS) return { ...state, problem: 'no-films' }
  return {
    ...state,
    ...{ phase: 'voting', films, shown: [...shown, ...films] },
    ...{ result: null, problem: null },
    people: state.people.map((person) => ({
      ...person,
      votes: {},
      finished: false,
    })),
  }
}

/** The room to store after something happened: null when nothing changed, 'over' at the limit. */
export function toStore(before: RoomState | undefined, after: RoomState) {
  if (before && JSON.stringify(before) === JSON.stringify(after)) return null
  const changes = (before?.changes ?? 0) + 1
  return changes > MAX_CHANGES ? 'over' : { ...after, changes }
}

/** When something next happens by itself: patience runs out, or the room ends. */
export const nextAlarm = ({ people, expires }: RoomState, now: number) =>
  Math.min(
    expires,
    ...people
      .flatMap(({ awaySince }) => awaySince ?? [])
      .map((since) => since + PATIENCE)
      .filter((time) => time > now),
  )

export function snapshot(
  state: RoomState,
  seat: string,
  now: number,
  picking: boolean,
): Snapshot | undefined {
  const you = state.people.find((person) => person.seat === seat)
  if (!you) return undefined
  const { services, end, vetoes, finished, votes } = you
  const { phase, films, result, problem } = state
  return {
    ...{ phase, films, result, problem, picking },
    host: hostOf(state, now),
    people: state.people.map((person) => ({
      seat: person.seat,
      name: person.name,
      voted: Object.keys(person.votes).length,
      finished: person.finished,
      away: person.awaySince !== null,
    })),
    you: { seat, services, end, vetoes, finished, votes },
    together: combine(state.people),
  }
}
