import { useEffect, useState } from 'react'

import { timetable } from '@/lib/evening'
import type { MoodName } from '@/lib/moods'
import { pickOne } from '@/lib/picker'
import { sharePicture } from '@/lib/picture'
import type { Library } from '@/library/types'
import { m } from '@/paraglide/messages.js'
import { getSeconds } from '@/server/titles.functions'
import type { Candidate, FilmLink } from '@/server/tmdb/evening'
import { EveningFilm, useDetails } from './evening-film'
import { plainButton } from './library-page'
import { knownTitles, randomSeed } from './three-picks'

const links: Record<FilmLink['type'], (link: { name: string }) => string> = {
  director: m.link_director,
  actor: m.link_actor,
  keyword: m.link_keyword,
}
/** First films to try before giving up. */
const ATTEMPTS = 4

interface Pair {
  first: number
  second: Candidate
  link: FilmLink
}

/** Two films and a break, joined by something they share. */
export function DoubleBill({
  pool,
  first: given,
  library,
  start,
  minutes,
  mood,
  anywhere,
}: {
  pool: Candidate[]
  /** The user's own choice for the first film. */
  first?: number
  library: Library | null
  start: string
  minutes: number
  mood?: MoodName
  anywhere?: true
}) {
  const [seed, setSeed] = useState(randomSeed)
  const [{ skip, wanted }] = useState(() => knownTitles(library, 'film'))
  /** Null when no pair fits, undefined while looking. */
  const [pair, setPair] = useState<Pair | null>()
  const details = useDetails(pair ? [pair.first, pair.second.id] : [])

  useEffect(() => {
    let current = true
    const options = { seed, wanted, thisYear: new Date().getFullYear() }
    async function look() {
      const tried = new Set(skip)
      for (let i = 0; i < ATTEMPTS && current; i++) {
        const first =
          given ?? pickOne(pool, 'loved', [], { ...options, skip: tried })?.id
        if (!first) break
        tried.add(first)
        const answers = await getSeconds({
          data: { first, minutes, mood, anywhere },
        })
        const usable = answers
          .map(({ link, films }) => ({
            link,
            second: pickOne(films, 'loved', [], { ...options, skip: tried }),
          }))
          .filter((one) => one.second)
        const chosen = usable[seed % usable.length]
        if (chosen?.second) {
          return { first, link: chosen.link, second: chosen.second }
        }
        if (given) break
      }
      return null
    }
    look().then(
      (found) => current && setPair(found),
      () => current && setPair(null),
    )
    return () => {
      current = false
    }
  }, [seed, pool, given, minutes, mood, anywhere, skip, wanted])

  const another = (
    <button
      type="button"
      className={`justify-self-center ${plainButton}`}
      onClick={() => {
        setPair(undefined)
        setSeed(randomSeed())
      }}
    >
      {m.double_another()}
    </button>
  )
  if (pair === null) {
    return (
      <div className="grid justify-items-start gap-5 gutter py-8">
        <p className="max-w-[40ch] text-2xl font-bold text-pretty">
          {m.double_none()}
        </p>
      </div>
    )
  }
  const first = pair && details.get(pair.first)
  const second = pair && details.get(pair.second.id)
  if (!pair || !first || !second) return <EveningPending count={2} />

  const times = timetable(start, first.runtime ?? 120, second.runtime ?? 120)
  const link = links[pair.link.type]({ name: pair.link.name })
  return (
    <div className="grid gap-8">
      <div className="mx-auto grid w-full max-w-[96rem] items-center gap-x-6 gap-y-5 px-4 lg:grid-cols-[1fr_minmax(13rem,18rem)_1fr]">
        <EveningFilm
          film={first}
          details={first}
          start={times.first}
          reason={m.double_first({ time: times.first })}
        />
        <div className="grid gap-6 py-2 lg:text-center">
          <p className="text-[clamp(1.75rem,2.6vw,2.5rem)] leading-[1.02] font-bold tracking-[-0.035em] text-balance">
            {link}
          </p>
          <ol
            aria-label={m.double_timetable()}
            className="grid gap-1.5 text-lg"
          >
            {[
              [times.first, first.title],
              [times.pause, m.double_break()],
              [times.second, second.title],
              [times.end, m.lights_on()],
            ].map(([time, text]) => (
              <li
                key={time}
                className="flex gap-4 rounded-2xl bg-chip px-4 py-2.5 text-left"
              >
                <strong>{time}</strong>
                <span className="min-w-0 [overflow-wrap:anywhere]">{text}</span>
              </li>
            ))}
          </ol>
        </div>
        <EveningFilm
          film={second}
          details={second}
          start={times.second}
          reason={m.double_second({ time: times.second })}
        />
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {another}
        <button
          type="button"
          className={plainButton}
          onClick={() =>
            sharePicture(
              [first, second],
              [link, `${times.first} – ${times.end}`],
            )
          }
        >
          {m.share_picture()}
        </button>
      </div>
    </div>
  )
}

export function EveningPending({ count }: { count: number }) {
  return (
    <div
      role="status"
      className="grid gap-3 px-4 sm:grid-cols-2 lg:mx-auto lg:w-full lg:max-w-[112rem] lg:grid-cols-3"
    >
      <span className="sr-only">{m.loading()}</span>
      {Array.from({ length: count }, (_, i) => i).map((i) => (
        <div
          key={i}
          className="aspect-[4/6.6] rounded-panel bg-chip motion-safe:animate-pulse"
        />
      ))}
    </div>
  )
}
