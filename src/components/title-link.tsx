import { Link } from '@tanstack/react-router'
import type { MouseEvent, ReactNode } from 'react'

import type { Kind } from '@/lib/browse'
import { formatRating } from '@/lib/format'
import { m } from '@/paraglide/messages.js'
import type { ListedTitle } from '@/server/tmdb/shared'
import { FilmColours } from './film-colours'
import { Poster } from './poster'
import { CardMarks } from './save-button'

/**
 * Lets the picture beside a link travel to the page it opens. Only the one clicked gets
 * the name, because a page can show a title or person twice.
 */
export const travel = (id: string) => (event: MouseEvent<HTMLElement>) => {
  const art = event.currentTarget
    .closest('li, article')
    ?.querySelector<HTMLElement>('[data-art]')
  if (art) art.style.viewTransitionName = `poster-${id}`
}

export function TitleLink({
  title,
  className,
  children,
}: {
  title: { kind: Kind; id: number }
  className?: string
  children: ReactNode
}) {
  return (
    <Link
      to={title.kind === 'film' ? '/film/$id' : '/tv/$id'}
      params={{ id: title.id }}
      className={className}
      onClick={travel(`${title.kind}-${title.id}`)}
    >
      {children}
    </Link>
  )
}

/** A film or show in the colours of its own poster. */
export function TitleCard({
  title,
  sizes,
  note,
}: {
  title: ListedTitle
  sizes: string
  /** Replaces the year, such as a role. */
  note?: string | null
}) {
  const detail = note ?? title.year
  return (
    <FilmColours
      poster={title.poster}
      className="group relative flex h-full flex-col rounded-3xl p-2 duration-200 ease-settle hover:-translate-y-1 motion-safe:transition-transform"
    >
      <Poster
        poster={title.poster}
        sizes={sizes}
        className="aspect-2/3 w-full rounded-2xl"
      />
      <div className="flex flex-1 flex-col justify-between gap-2 px-2 pt-3 pb-2">
        <h3 className="text-[1.2rem] leading-[1.05] [overflow-wrap:anywhere]">
          <TitleLink
            title={title}
            className="outline-none after:absolute after:inset-0 after:rounded-3xl focus-visible:after:outline-3 focus-visible:after:outline-offset-3 focus-visible:after:outline-ground-ink"
          >
            {title.title}
          </TitleLink>
        </h3>
        <p className="flex min-h-6 items-baseline justify-between gap-3 leading-tight">
          <span>{detail}</span>
          {title.rating && (
            <span className="font-bold">
              <span className="sr-only">{m.rated()} </span>
              {formatRating(title.rating)}
            </span>
          )}
        </p>
      </div>
      <CardMarks title={title} />
    </FilmColours>
  )
}

export const cardGrid =
  'grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5'
export const cardSizes =
  '(min-width: 1280px) 19vw, (min-width: 1024px) 24vw, (min-width: 640px) 31vw, 46vw'

/** A card of a fixed width, for a Scroller. */
export function StripCard({
  title,
  note,
}: {
  title: ListedTitle
  note?: string
}) {
  return (
    <li className="w-[clamp(10.5rem,17vw,15rem)] snap-start pt-1">
      <TitleCard title={title} sizes="15rem" note={note} />
    </li>
  )
}
