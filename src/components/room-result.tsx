import type { ReactNode } from 'react'

import { toClock } from '@/lib/evening'
import type { Result } from '@/lib/room'
import { useNow } from '@/lib/use-now'
import { m } from '@/paraglide/messages.js'
import { EveningFilm, useDetails } from './evening-film'
import { mainButton } from './library-page'
import type { RoomProps } from './room-lobby'

/** The film everyone wants, or how close it was. */
export function RoomResult({
  room,
  send,
  connected,
  result,
  live,
}: RoomProps & {
  result: Result
  /** The vote has just ended in front of the user. */
  live: boolean
}) {
  const { you, people, host } = room
  const { matches, closest, voters } = result
  const [match, ...others] = matches
  const mine = room.films.filter((film) => you.votes[film])
  const shown = match ? matches : closest.map(({ film }) => film)
  const details = useDetails([...new Set([...shown, ...mine])])
  const now = useNow()
  const start = now ? toClock(now.getHours() * 60 + now.getMinutes()) : '20:00'

  const film = (id: number, reason: ReactNode, match = false) => {
    const known = details.get(id)
    return (
      known && (
        <EveningFilm
          film={known}
          details={known}
          start={start}
          reason={reason}
          dim={match && live}
          wide={match}
        />
      )
    )
  }
  const grid = (ids: number[], reason: (id: number) => ReactNode) => (
    <ul className="grid gap-3 px-4 sm:grid-cols-2 lg:mx-auto lg:w-full lg:max-w-[112rem] lg:grid-cols-3 lg:px-2.5">
      {ids.map((id) => (
        <li key={id} className="flex min-w-0">
          {film(id, reason(id))}
        </li>
      ))}
    </ul>
  )
  return (
    <div className="grid grid-cols-1 gap-8">
      <h1 className="gutter pt-4 text-[clamp(2.75rem,8vw,7.5rem)] leading-[0.9] tracking-[-0.055em] text-balance">
        {match ? m.room_match() : m.room_no_match()}
      </h1>
      {match ? (
        <>
          <div className="mx-auto w-full max-w-[96rem] px-4">
            {film(match, m.room_match_reason({ count: voters }), true)}
          </div>
          {others.length > 0 && (
            <section className="grid gap-5">
              <h2 className="gutter text-[clamp(1.75rem,3.4vw,3rem)]">
                {m.room_also()}
              </h2>
              {grid(others, () => m.room_match_reason({ count: voters }))}
            </section>
          )}
        </>
      ) : closest.length > 0 ? (
        grid(shown, (id) =>
          m.room_votes({
            yes: closest.find(({ film }) => film === id)?.yes ?? 0,
            total: voters,
          }),
        )
      ) : (
        <section className="grid gap-5">
          <p className="max-w-[44ch] gutter text-2xl leading-snug font-bold tracking-tight text-pretty">
            {mine.length > 0 ? m.room_only_yours() : m.room_none_yours()}
          </p>
          {grid(mine, () => m.room_your_yes())}
        </section>
      )}
      <div className="gutter pt-2">
        {host === you.seat ? (
          <button
            type="button"
            disabled={!connected}
            onClick={() => send({ type: 'again' })}
            className={`${mainButton} min-h-16! px-8! text-xl`}
          >
            {m.room_again()}
          </button>
        ) : (
          <p className="text-xl font-bold">
            {m.room_host_again({
              host: people.find(({ seat }) => seat === host)?.name ?? '',
            })}
          </p>
        )}
      </div>
    </div>
  )
}
