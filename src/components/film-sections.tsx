import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { formatRegion } from '@/lib/format'
import { imageUrl } from '@/lib/image'
import type { Film, ListedFilm } from '@/server/tmdb/film'
import { FilmColours } from './film-colours'
import { Poster } from './poster'

const heading = 'text-[clamp(2rem,4vw,3.5rem)]'

export function Cast({ cast }: { cast: Film['cast'] }) {
  if (cast.length === 0) return null
  return (
    <section aria-labelledby="cast" className="grid gap-6">
      <h2 id="cast" className={`gutter ${heading}`}>
        Cast
      </h2>
      <section
        aria-label="Cast, scrollable"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling area must be reachable by keyboard
        tabIndex={0}
        className="snap-x [scroll-padding-inline:clamp(1rem,2.4vw,2.5rem)] [scrollbar-width:none] overflow-x-auto focus-visible:-outline-offset-4"
      >
        <ul className="flex w-max gap-3 gutter">
          {cast.map((person) => (
            <li
              key={person.id}
              className="w-[clamp(8.25rem,13vw,11.5rem)] snap-start leading-tight"
            >
              {person.photo ? (
                <img
                  src={imageUrl(person.photo, 'w342')}
                  alt=""
                  loading="lazy"
                  width={342}
                  height={428}
                  className="mb-3 aspect-4/5 w-full rounded-art object-cover"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="mb-3 grid aspect-4/5 place-items-center rounded-art bg-film text-5xl font-bold tracking-tighter text-film-ink"
                >
                  {initials(person.name)}
                </div>
              )}
              <p className="font-bold">{person.name}</p>
              {person.character && (
                <p className="text-white/80">{person.character}</p>
              )}
            </li>
          ))}
        </ul>
      </section>
    </section>
  )
}

function initials(name: string) {
  const words = name.split(' ')
  return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : ''))
    .toUpperCase()
    .trim()
}

export function WhereToWatch({
  availability,
  region,
}: {
  availability: Film['availability']
  region: string
}) {
  const place = formatRegion(region)
  const { stream = [], rent = [], buy = [] } = availability ?? {}
  return (
    <section aria-labelledby="where" className="grid content-start gap-6">
      <h2 id="where" className={heading}>
        Where to watch
      </h2>
      <dl className="grid gap-5">
        <Services label={`Stream in ${place}`} services={stream}>
          Not available to stream in {place}.
        </Services>
        {rent.length > 0 && <Services label="Rent" services={rent} />}
        {buy.length > 0 && <Services label="Buy" services={buy} />}
      </dl>
      <p className="text-sm text-white/80">
        Availability from JustWatch.{' '}
        {availability && (
          <a
            href={availability.link}
            className="inline-block py-2 underline underline-offset-4"
          >
            See the offers on TMDB
          </a>
        )}
      </p>
    </section>
  )
}

function Services({
  label,
  services,
  children,
}: {
  label: string
  services: { id: number; name: string; logo: string | null }[]
  children?: ReactNode
}) {
  return (
    <div className="grid gap-2">
      <dt className="text-white/80">{label}</dt>
      {services.length > 0 ? (
        <dd className="flex flex-wrap gap-2">
          {services.map((service) => (
            <span
              key={service.id}
              className="flex min-h-12 items-center gap-3 rounded-2xl bg-white/12 px-4 font-bold"
            >
              {service.logo && (
                <img
                  src={imageUrl(service.logo, 'w92')}
                  alt=""
                  loading="lazy"
                  className="-ml-2 size-9 rounded-lg"
                />
              )}
              {service.name}
            </span>
          ))}
        </dd>
      ) : (
        <dd className="text-xl">{children}</dd>
      )}
    </div>
  )
}

export function SimilarFilms({ films }: { films: ListedFilm[] }) {
  if (films.length === 0) return null
  return (
    <section aria-labelledby="similar" className="grid gap-6 gutter">
      <h2 id="similar" className={heading}>
        If not this one
      </h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {films.map((film) => (
          <li key={film.id}>
            <Link
              to="/film/$filmId"
              params={{ filmId: film.id }}
              className="group block h-full rounded-3xl"
            >
              <FilmColours
                poster={film.poster}
                className="grid h-full content-start gap-3 rounded-3xl p-2 duration-200 ease-settle group-hover:-translate-y-1 motion-safe:transition-transform"
              >
                <Poster
                  poster={film.poster}
                  sizes="(min-width: 1280px) 16vw, (min-width: 640px) 30vw, 46vw"
                  className="aspect-2/3 w-full rounded-2xl"
                />
                <div className="px-2 pb-2">
                  <h3 className="text-xl">{film.title}</h3>
                  {film.year && <p className="mt-1">{film.year}</p>}
                </div>
              </FilmColours>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
