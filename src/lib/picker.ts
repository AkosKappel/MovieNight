import type { Candidate } from '@/server/tmdb/evening'

/** Why a film is suggested. Three picks are three different reasons. */
export const roles = ['loved', 'recent', 'gem'] as const
export type Role = (typeof roles)[number]
export interface Pick {
  film: Candidate
  role: Role
}

const RECENT_YEARS = 3
const GEM_VOTES = 2500
const GEM_RATING = 6.8

const fits: Record<Role, (film: Candidate, thisYear: number) => boolean> = {
  loved: ({ rating, votes }) => (rating ?? 0) >= 7.5 && votes >= GEM_VOTES,
  recent: ({ year }, thisYear) => (year ?? 0) >= thisYear - RECENT_YEARS,
  gem: ({ rating, votes }) => (rating ?? 0) >= GEM_RATING && votes < GEM_VOTES,
}

interface Options {
  /** The same seed gives the same picks. */
  seed: number
  thisYear: number
  /** Never suggested (again). */
  skip?: ReadonlySet<number>
  /** Films the user wants to see come first. */
  wanted?: ReadonlySet<number>
}

/** Up to three films that differ in why they are suggested, in genre and in age. */
export function pickThree(pool: Candidate[], options: Options): Pick[] {
  const picks: Pick[] = []
  for (const role of roles) {
    const film = pickOne(pool, role, picks, options)
    if (film) picks.push({ film, role })
  }
  return picks
}

/** One film for a role, as different as possible from those beside it. */
export function pickOne(
  pool: Candidate[],
  role: Role,
  beside: Pick[],
  { seed, thisYear, skip, wanted }: Options,
): Candidate | undefined {
  const taken = new Set(beside.map(({ film }) => film.id))
  const random = randomFrom(seed + roles.indexOf(role))
  const rank = (film: Candidate) =>
    (fits[role](film, thisYear) ? 4 : 0) +
    (wanted?.has(film.id) ? 3 : 0) -
    beside.filter(
      ({ film: other }) =>
        other.genres[0] === film.genres[0] ||
        Math.abs((other.year ?? 0) - (film.year ?? 0)) < 3,
    ).length
  return pool
    .filter(({ id }) => !taken.has(id) && !skip?.has(id))
    .map((film) => ({ film, rank: rank(film), chance: random() }))
    .sort((a, b) => b.rank - a.rank || b.chance - a.chance)[0]?.film
}

/** The mulberry32 generator: small, and the same everywhere. */
function randomFrom(seed: number) {
  let state = seed | 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32
  }
}
