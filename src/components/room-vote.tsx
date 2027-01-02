import { Check, X } from 'lucide-react'
import { type PointerEvent, useEffect, useRef, useState } from 'react'
import { formatRuntime } from '@/lib/format'
import { m } from '@/paraglide/messages.js'
import { type EveningDetails, filmButton, useDetails } from './evening-film'
import { FilmColours } from './film-colours'
import { mainButton } from './library-page'
import { Poster } from './poster'
import type { RoomProps } from './room-lobby'
import { Toggle } from './toggle'

const SWIPE = 90

/** One film at a time, then a last look at all of them. */
export function RoomVote({ room, send, connected }: RoomProps) {
  const { films, you } = room
  const details = useDetails(films)
  // Kept here too, so a vote shows at once and survives a lost connection.
  const [votes, setVotes] = useState(you.votes)
  const [at, setAt] = useState(() => films.findIndex((id) => !(id in votes)))
  const film = films[at]

  const latest = useRef({ votes, sent: you.votes })
  latest.current = { votes, sent: you.votes }
  useEffect(() => {
    if (!connected) return
    const { votes, sent } = latest.current
    for (const [film, yes] of Object.entries(votes)) {
      if (sent[Number(film)] !== yes) {
        send({ type: 'vote', film: Number(film), yes })
      }
    }
  }, [connected, send])

  function vote(id: number, yes: boolean) {
    const next = { ...votes, [id]: yes }
    setVotes(next)
    send({ type: 'vote', film: id, yes })
    if (id === film) setAt(films.findIndex((one) => !(one in next)))
  }

  if (you.finished) {
    return <Waiting {...{ room, send, connected }} />
  }
  if (film === undefined) {
    return (
      <div className="mx-auto grid w-full max-w-4xl justify-items-start gap-6 gutter pt-6">
        <h1 className="text-[clamp(2.25rem,5vw,4.5rem)] leading-[0.95] tracking-[-0.045em]">
          {m.room_check()}
        </h1>
        <ul className="grid w-full gap-2">
          {films.map((id) => {
            const { title, poster } = details.get(id) ?? {}
            return (
              <li
                key={id}
                className="flex items-center gap-4 rounded-art bg-chip p-2 pr-3"
              >
                <Poster
                  poster={poster ?? null}
                  sizes="3.5rem"
                  className="aspect-2/3 w-14 shrink-0 rounded-xl"
                />
                <span className="min-w-0 flex-1 text-lg leading-tight font-bold [overflow-wrap:anywhere]">
                  {title}
                </span>
                <Toggle on={votes[id]} onClick={() => vote(id, !votes[id])}>
                  {votes[id] ? m.room_yes() : m.room_no()}
                  <span className="sr-only">: {title}</span>
                </Toggle>
              </li>
            )
          })}
        </ul>
        <button
          type="button"
          disabled={!connected}
          onClick={() => send({ type: 'finish' })}
          className={`${mainButton} min-h-16! px-8! text-xl`}
        >
          {m.room_finish()}
        </button>
        <p className="max-w-[52ch] text-pretty">{m.room_secret()}</p>
      </div>
    )
  }
  return (
    <Ballot
      film={details.get(film)}
      // TMDB no longer has it, else it would have come with the others.
      gone={details.size > 0 && !details.has(film)}
      place={at + 1}
      total={films.length}
      onVote={(yes) => vote(film, yes)}
      onBack={at > 0 ? () => setAt(at - 1) : undefined}
    />
  )
}

function Ballot({
  film,
  gone,
  place,
  total,
  onVote,
  onBack,
}: {
  film: EveningDetails | undefined
  gone: boolean
  place: number
  total: number
  onVote: (yes: boolean) => void
  onBack?: () => void
}) {
  const start = useRef<number>(undefined)
  const [drag, setDrag] = useState(0)
  function release(event: PointerEvent) {
    if (start.current === undefined) return
    const distance = event.clientX - start.current
    start.current = undefined
    setDrag(0)
    if (film && Math.abs(distance) > SWIPE) onVote(distance > 0)
  }
  const facts = [film?.year, film?.runtime && formatRuntime(film.runtime)]
  return (
    <div className="mx-auto flex w-full max-w-[96rem] flex-1 flex-col gap-3 px-3 sm:px-4">
      <div className="flex items-center gap-1.5 px-1">
        <p className="sr-only">{m.room_place({ place, total })}</p>
        {Array.from({ length: total }, (_, i) => i).map((i) => (
          <span
            key={i}
            className={`h-1.5 flex-1 rounded-full ${i < place ? 'bg-ground-ink' : 'bg-chip'}`}
          />
        ))}
      </div>
      <FilmColours
        key={film?.id}
        poster={film?.poster ?? null}
        onPointerDown={(event) => {
          if (event.pointerType !== 'mouse') start.current = event.clientX
        }}
        onPointerMove={(event) => {
          if (start.current !== undefined) {
            setDrag(event.clientX - start.current)
          }
        }}
        onPointerUp={release}
        onPointerCancel={() => {
          start.current = undefined
          setDrag(0)
        }}
        // Up and down still scrolls.
        className="ballot grid flex-1 touch-pan-y grid-rows-[minmax(0,1fr)_auto] rounded-panel p-3 select-none sm:grid-cols-2 sm:grid-rows-1 sm:p-4"
      >
        <div
          className="contents"
          style={{ '--drag': `${drag}px` } as React.CSSProperties}
        >
          <div className="relative min-h-[38dvh] sm:min-h-[34rem]">
            <Poster
              poster={film?.poster ?? null}
              sizes="(min-width: 640px) 46vw, 92vw"
              eager
              className="ballot-poster absolute inset-0 size-full rounded-art"
            />
          </div>
          <div className="flex flex-col gap-3 px-2 pt-5 pb-2 sm:justify-center sm:px-[clamp(1.5rem,4vw,4rem)] sm:py-8">
            <div aria-live="polite" className="grid gap-3">
              <h1 className="text-[clamp(2.25rem,5vw,5.5rem)] leading-[0.94] tracking-[-0.05em] [overflow-wrap:anywhere]">
                {film?.title}
              </h1>
              <p className="min-h-7 text-lg leading-snug">
                {facts.filter(Boolean).join(', ')}
                {film?.service &&
                  `, ${m.evening_on({ service: film.service })}`}
              </p>
            </div>
            <p className="line-clamp-3 max-w-[56ch] text-pretty sm:line-clamp-6 sm:text-lg">
              {film?.overview}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:mt-6 sm:max-w-lg">
              <button
                type="button"
                disabled={!film && !gone}
                onClick={() => onVote(false)}
                className={`${filmButton} flex min-h-18! items-center justify-center gap-2.5 text-xl`}
              >
                <X />
                {m.room_no()}
              </button>
              <button
                type="button"
                disabled={!film}
                onClick={() => onVote(true)}
                className="flex min-h-18 items-center justify-center gap-2.5 rounded-button bg-film-ink px-4 text-xl font-bold text-film"
              >
                <Check />
                {m.room_yes()}
              </button>
            </div>
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="min-h-11 self-start underline underline-offset-4"
              >
                {m.room_back()}
              </button>
            )}
          </div>
        </div>
      </FilmColours>
    </div>
  )
}

/** After finishing: who is still choosing, never what anyone chose. */
function Waiting({ room, send, connected }: RoomProps) {
  return (
    <div className="grid justify-items-start gap-8 gutter pt-6">
      <h1 className="max-w-[14ch] text-[clamp(2.5rem,7vw,6.5rem)] leading-[0.92] tracking-[-0.055em] text-balance">
        {m.room_waiting_votes()}
      </h1>
      <ul className="grid w-full max-w-2xl gap-2">
        {room.people.map(({ seat, name, voted, finished, away }) => (
          <li
            key={seat}
            className="relative isolate flex items-center justify-between gap-4 overflow-clip rounded-art bg-chip px-5 py-4 text-xl font-bold tracking-tight"
          >
            <span
              aria-hidden="true"
              className="absolute inset-0 -z-10 origin-left bg-ground-ink/12 duration-500 motion-safe:transition-transform"
              style={{ scale: `${voted / room.films.length} 1` }}
            />
            <span className="min-w-0 [overflow-wrap:anywhere]">{name}</span>
            <span className="shrink-0 text-base font-medium">
              {finished
                ? m.room_done()
                : away
                  ? m.room_away()
                  : m.room_choosing()}
            </span>
          </li>
        ))}
      </ul>
      <p className="max-w-[52ch] text-lg text-pretty">{m.room_secret()}</p>
      {/* Someone who left or will not finish would else hold the room up until it ends. */}
      {room.host === room.you.seat && (
        <button
          type="button"
          disabled={!connected}
          onClick={() => send({ type: 'again' })}
          className="min-h-11 text-lg underline underline-offset-4"
        >
          {m.room_start_over()}
        </button>
      )}
    </div>
  )
}
