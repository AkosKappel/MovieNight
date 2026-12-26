import { type ReactNode, useEffect, useRef, useState } from 'react'

import { addMinutes } from '@/lib/evening'
import { formatRuntime } from '@/lib/format'
import { today } from '@/library/library'
import { m } from '@/paraglide/messages.js'
import { getPicks } from '@/server/titles.functions'
import type { ListedTitle } from '@/server/tmdb/shared'
import { FilmColours } from './film-colours'
import { LightsDown } from './lights-down'
import { Poster } from './poster'
import { CardMarks } from './save-button'
import { TitleLink } from './title-link'

export type EveningDetails = Awaited<ReturnType<typeof getPicks>>[number]

/** Length, services and picture of the films shown, fetched once for each. */
export function useDetails(ids: number[]) {
  const [details, setDetails] = useState(new Map<number, EveningDetails>())
  const missing = ids.filter((id) => !details.has(id))
  const wanted = missing.join()
  useEffect(() => {
    if (!wanted) return
    let current = true
    getPicks({ data: wanted.split(',').map(Number) }).then(
      (films) => {
        if (!current) return
        setDetails(
          (known) =>
            new Map([...known, ...films.map((f) => [f.id, f] as const)]),
        )
      },
      // The suggestion stands without them.
      () => {},
    )
    return () => {
      current = false
    }
  }, [wanted])
  return details
}

/** For how long "not tonight" keeps a film away. */
export const HIDDEN_DAYS = 30
export const hiddenUntil = () => today(HIDDEN_DAYS)

/** A film suggested for this evening, in its own colours. */
export function EveningFilm({
  film,
  details,
  start,
  reason,
  dim = false,
  wide = false,
  children,
}: {
  film: ListedTitle
  details: EveningDetails | undefined
  start: string
  reason: ReactNode
  /** Turns the lights down at once, without waiting for the button. */
  dim?: boolean
  /** Poster and text side by side where there is room. */
  wide?: boolean
  /** Buttons beside "Watch this". */
  children?: ReactNode
}) {
  const lightsDown = useRef<HTMLDialogElement>(null)
  const ready = dim && details !== undefined
  useEffect(() => {
    if (ready) lightsDown.current?.showModal()
  }, [ready])
  return (
    <FilmColours
      poster={film.poster}
      className={`group flex h-full w-full flex-col rounded-panel p-3 ${wide ? 'lg:grid lg:grid-cols-2 lg:items-center' : ''}`}
    >
      <div className="relative">
        <Poster
          poster={film.poster}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 92vw"
          eager
          className={`aspect-4/5 w-full rounded-art ${wide ? 'lg:max-h-[42rem]' : ''}`}
        />
        <CardMarks title={film} />
      </div>
      <div
        className={`flex flex-1 flex-col gap-3 px-2 pt-5 pb-2 sm:px-3 ${wide ? 'lg:px-[clamp(2rem,4vw,4rem)]' : ''}`}
      >
        <p className="text-lg leading-tight">{reason}</p>
        <h2
          className={`leading-[0.96] [overflow-wrap:anywhere] ${wide ? 'text-[clamp(2.25rem,5.4vw,6rem)] tracking-[-0.05em]' : 'text-[clamp(2rem,3.1vw,3.25rem)]'}`}
        >
          <TitleLink
            title={film}
            className="decoration-4 underline-offset-8 hover:underline"
          >
            {film.title}
          </TitleLink>
        </h2>
        <p className="min-h-14 text-lg leading-snug">
          {[film.year, details?.runtime && formatRuntime(details.runtime)]
            .filter(Boolean)
            .join(', ')}
          {details?.service &&
            `, ${m.evening_on({ service: details.service })}`}
          {details?.runtime && (
            <strong className="block">
              {m.evening_ends({ time: addMinutes(start, details.runtime) })}
            </strong>
          )}
        </p>
        <div
          className={`flex flex-wrap items-center gap-2 pt-2 ${wide ? '' : 'mt-auto'}`}
        >
          <button
            type="button"
            disabled={!details}
            onClick={() => lightsDown.current?.showModal()}
            className="min-h-13 rounded-button bg-film-ink px-6 font-bold text-film duration-150 hover:scale-103 active:scale-97 motion-safe:transition-transform"
          >
            {m.evening_choose()}
          </button>
          {children}
        </div>
      </div>
      {details && <LightsDown film={details} ref={lightsDown} />}
    </FilmColours>
  )
}

export const filmButton =
  'min-h-13 rounded-button px-4 font-bold inset-ring-2 inset-ring-current/45 hover:inset-ring-current'
