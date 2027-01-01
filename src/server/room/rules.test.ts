import { expect, test } from 'vitest'

import { clientMessage, MAX_CHANGES, MAX_PEOPLE, roomCode } from '@/lib/room'
import type { Candidate } from '../tmdb/evening'
import {
  act,
  combine,
  hostOf,
  join,
  minutesLeft,
  newRoom,
  nextAlarm,
  PATIENCE,
  type RoomState,
  setAway,
  settle,
  snapshot,
  startVote,
  toStore,
} from './rules'

const NOW = 1_000_000
const EXPIRES = NOW + 86_400_000
const pool = Array.from(
  { length: 20 },
  (_, i): Candidate => ({
    ...{ kind: 'film', id: i + 1, title: `Film ${i + 1}`, poster: null },
    ...{ year: 1970 + i, rating: 8, votes: 5000, genres: [i] },
  }),
)

/** A room with these people, and their seats. */
function room(...names: string[]) {
  let state = newRoom('SK', EXPIRES)
  const seats = names.map((name) => {
    const joined = join(state, { name, token: name }, NOW)
    if (!joined) throw new Error('full')
    state = joined[0]
    return joined[1]
  })
  return { state, seats }
}
const voting = (state: RoomState) => startVote(state, pool, 1, 2026)

/** Says yes to these places in the list, no to the rest, and finishes. */
function votes(state: RoomState, seat: string, yes: number[]) {
  const voted = state.films.reduce(
    (now, film, i) =>
      act(now, seat, { type: 'vote', film, yes: yes.includes(i) }, NOW),
    state,
  )
  return act(voted, seat, { type: 'finish' }, NOW)
}

test('the same token gets the same seat, and a full room is full', () => {
  const { state, seats } = room('Ana', 'Ben')
  const back = join(state, { name: 'Anna', token: 'Ana' }, NOW)
  expect(back?.[1]).toBe(seats[0])
  expect(back?.[0].people.map(({ name }) => name)).toEqual(['Anna', 'Ben'])

  const full = room(...Array.from({ length: MAX_PEOPLE }, (_, i) => `P${i}`))
  const late = { name: 'Late', token: 'late' }
  expect(join(full.state, late, NOW)).toBeUndefined()
  const away = setAway(full.state, full.seats[3], NOW - PATIENCE)
  expect(join(away, late, NOW)?.[0].people).toHaveLength(MAX_PEOPLE)
})

test('combines the wishes of everyone', () => {
  const together = combine([
    { services: [8, 337], end: 500, vetoes: [27] },
    { services: [8], end: null, vetoes: [27, 10402] },
    { services: [], end: 300, vetoes: [] },
  ])
  expect(together).toEqual({
    services: [8, 337],
    end: 300,
    vetoes: [27, 10402],
  })
  expect(minutesLeft(NOW + 118 * 60_000, NOW)).toBe(115)
  expect(minutesLeft(NOW - 1, NOW)).toBe(0)
  expect(minutesLeft(null, NOW)).toBe(240)
})

test('a film everyone said yes to is the match', () => {
  const { state, seats } = room('Ana', 'Ben')
  const open = voting(state)
  expect(new Set(open.films).size).toBe(12)
  const half = votes(open, seats[0], [2, 5])
  expect(half.phase).toBe('voting')
  const done = votes(half, seats[1], [5, 7])
  expect(done).toMatchObject({
    phase: 'result',
    result: { matches: [open.films[5]], closest: [], voters: 2 },
  })
})

test('two people without a match learn nothing about each other', () => {
  const { state, seats } = room('Ana', 'Ben')
  const done = votes(votes(voting(state), seats[0], [1]), seats[1], [2])
  expect(done.result).toEqual({ matches: [], closest: [], voters: 2 })
})

test('three people without a match see the closest films', () => {
  const { state, seats } = room('Ana', 'Ben', 'Cyd')
  let now = voting(state)
  const [, second, third] = now.films
  now = votes(now, seats[0], [1, 2])
  now = votes(now, seats[1], [1])
  now = votes(now, seats[2], [2, 4])
  expect(now.result?.closest).toEqual([
    { film: second, yes: 2 },
    { film: third, yes: 2 },
  ])
})

test('never sends the votes of others', () => {
  const { state, seats } = room('Ana', 'Ben')
  const half = votes(voting(state), seats[0], [0])
  const seen = snapshot(half, seats[1], NOW, false)
  expect(seen?.you.votes).toEqual({})
  expect(seen?.people[0]).toEqual({
    ...{ seat: seats[0], name: 'Ana', voted: 12, finished: true, away: false },
  })
  const text = JSON.stringify(seen)
  expect(text).not.toContain('true,"votes"')
  expect(text).not.toContain('token')
})

test('refuses votes that do not count', () => {
  const { state, seats } = room('Ana', 'Ben')
  const open = voting(state)
  const [seat] = seats
  const vote = (film: number) => ({ type: 'vote', film, yes: true }) as const
  expect(act(open, seat, vote(999), NOW)).toBe(open)
  expect(act(state, seat, vote(1), NOW)).toBe(state)
  // Not before every film has a vote, and not after finishing.
  expect(act(open, seat, { type: 'finish' }, NOW)).toBe(open)
  const done = votes(open, seat, [])
  expect(act(done, seat, vote(open.films[0]), NOW)).toBe(done)
})

test('someone gone for long holds nobody up, and comes back to their seat', () => {
  const { state, seats } = room('Ana', 'Ben', 'Cyd')
  let now = votes(votes(voting(state), seats[1], [3]), seats[2], [3])
  now = setAway(now, seats[0], NOW)
  expect(nextAlarm(now, NOW)).toBe(NOW + PATIENCE)
  expect(settle(now, NOW + PATIENCE - 1).phase).toBe('voting')
  const later = settle(now, NOW + PATIENCE)
  expect(later.result?.matches).toEqual([now.films[3]])
  expect(nextAlarm(later, NOW + PATIENCE)).toBe(EXPIRES)

  expect(hostOf(now, NOW)).toBe(seats[0])
  expect(hostOf(now, NOW + PATIENCE)).toBe(seats[1])
  const back = join(now, { name: 'Ana', token: 'Ana' }, NOW + PATIENCE)
  expect(back && hostOf(back[0], NOW + PATIENCE)).toBe(seats[0])
})

test('only the host starts again, with other films', () => {
  const { state, seats } = room('Ana', 'Ben')
  const first = voting(state)
  expect(act(first, seats[1], { type: 'again' }, NOW)).toBe(first)
  const lobby = act(first, seats[0], { type: 'again' }, NOW)
  expect(lobby.phase).toBe('lobby')
  const second = voting(lobby)
  expect(second.films.filter((film) => first.films.includes(film))).toEqual([])
  expect(startVote(state, pool.slice(0, 2), 1, 2026).problem).toBe('no-films')
})

test('reads codes the way people type them, and refuses other input', () => {
  expect(roomCode.parse(' bcd-f23 ')).toBe('BCDF23')
  expect(roomCode.safeParse('BCDFA3').success).toBe(false)
  const join = { type: 'join', name: '  ', token: crypto.randomUUID() }
  expect(clientMessage.safeParse(join).success).toBe(false)
  expect(clientMessage.safeParse({ type: 'state' }).success).toBe(false)
})

test('only changes are stored, and not without end', () => {
  const { state, seats } = room('Ana', 'Ben')
  const first = toStore(undefined, state)
  if (!first || first === 'over') throw new Error('not stored')
  expect(first.changes).toBe(1)
  // A wish for something that is not possible now changes nothing.
  expect(toStore(first, act(first, seats[0], { type: 'again' }, NOW))).toBe(
    null,
  )
  const none = { services: [], end: null, vetoes: [] }
  const same = { type: 'preferences' as const, ...none }
  expect(toStore(first, act(first, seats[0], same, NOW))).toBe(null)

  const away = setAway(first, seats[0], NOW)
  expect(toStore(first, away)).toMatchObject({ changes: 2 })
  expect(toStore({ ...first, changes: MAX_CHANGES }, away)).toBe('over')
})
