import { useState } from 'react'
import type { Kind } from '@/lib/browse'
import { type Pick, pickOne, pickThree, type Role } from '@/lib/picker'
import { edit, today } from '@/library/library'
import { type Library, refOf } from '@/library/types'
import { m } from '@/paraglide/messages.js'
import type { Candidate } from '@/server/tmdb/evening'
import {
  EveningFilm,
  filmButton,
  hiddenUntil,
  useDetails,
} from './evening-film'
import { plainButton } from './library-page'

const reasons: Record<Role, () => string> = {
  loved: m.reason_loved,
  recent: m.reason_recent,
  gem: m.reason_gem,
}

/** Three films or shows with three reasons, chosen from `pool` without what was seen. */
export function ThreePicks({
  pool,
  kind,
  library,
  start,
  minutes,
}: {
  pool: Candidate[]
  kind: Kind
  library: Library | null
  start: string
  /** The length of the evening. */
  minutes: number
}) {
  const [{ skip, wanted }] = useState(() => knownTitles(library, kind))
  const options = (shown: number[], seed: number) => ({
    ...{ seed, wanted, thisYear: new Date().getFullYear() },
    skip: new Set([...skip, ...shown]),
  })
  const [state, setState] = useState(() => {
    const seed = randomSeed()
    return deal(pickThree(pool, options([], seed)), [], seed)
  })
  const { picks, shown, seed } = state
  const details = useDetails(
    picks.map(({ film }) => film.id),
    kind,
  )

  function another(index: number) {
    const beside = picks.filter((_, i) => i !== index)
    const { role } = picks[index]
    const film = pickOne(pool, role, beside, options(shown, seed + 1))
    setState(
      deal(film ? picks.with(index, { film, role }) : beside, shown, seed + 1),
    )
  }

  if (picks.length === 0) {
    return (
      <div className="grid justify-items-start gap-5 gutter py-8">
        <p className="max-w-[40ch] text-2xl font-bold text-pretty">
          {shown.length > 0 ? m.evening_no_more() : m.evening_all_seen()}
        </p>
        {shown.length > 0 && (
          <button
            type="button"
            className={plainButton}
            onClick={() =>
              setState(
                deal(pickThree(pool, options([], seed + 1)), [], seed + 1),
              )
            }
          >
            {m.evening_again()}
          </button>
        )}
      </div>
    )
  }
  return (
    <div className="grid gap-6">
      <ul
        aria-label={m.evening_picks()}
        className="grid gap-3 px-4 sm:grid-cols-2 lg:mx-auto lg:w-full lg:max-w-[112rem] lg:grid-cols-3 lg:px-2.5"
      >
        {picks.map(({ film, role }, i) => (
          <li key={role} className="flex min-w-0">
            <EveningFilm
              key={film.id}
              film={film}
              details={details.get(film.id)}
              start={start}
              minutes={minutes}
              reason={
                wanted.has(film.id) ? m.reason_watchlist() : reasons[role]()
              }
            >
              <button
                type="button"
                className={filmButton}
                onClick={() => another(i)}
              >
                {m.evening_another()}
              </button>
              <button
                type="button"
                className="min-h-13 px-2 underline underline-offset-4"
                onClick={() => {
                  edit(m.evening_hidden({ title: film.title }), (db) =>
                    db.hideUntil(film, hiddenUntil()),
                  )
                  another(i)
                }}
              >
                {m.evening_not_tonight()}
              </button>
            </EveningFilm>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className={`justify-self-center ${plainButton}`}
        onClick={() =>
          setState(
            deal(pickThree(pool, options(shown, seed + 1)), shown, seed + 1),
          )
        }
      >
        {m.evening_three_others()}
      </button>
    </div>
  )
}

const deal = (picks: Pick[], shown: number[], seed: number) => ({
  picks,
  seed,
  shown: [...new Set([...shown, ...picks.map(({ film }) => film.id)])],
})

export const randomSeed = () => Math.floor(Math.random() * 2 ** 31)

/** What to leave out tonight, and what the user has been meaning to see. */
export function knownTitles(library: Library | null, wantedKind: Kind) {
  const skip = new Set<number>()
  const wanted = new Set<number>()
  if (!library) return { skip, wanted }
  const day = today()
  // A show that was begun is offered above, with its next episode.
  for (const key of [...library.viewings.keys(), ...library.episodes.keys()]) {
    const { kind, id } = refOf(key)
    if (kind === wantedKind) skip.add(id)
  }
  for (const { key, hiddenUntil, watchlistedAt } of library.entries.values()) {
    const { kind, id } = refOf(key)
    if (kind !== wantedKind) continue
    if (hiddenUntil && hiddenUntil > day) skip.add(id)
    if (watchlistedAt) wanted.add(id)
  }
  return { skip, wanted }
}
