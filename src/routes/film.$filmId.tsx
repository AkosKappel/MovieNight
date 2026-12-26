import { createFileRoute, notFound } from '@tanstack/react-router'
import { type ReactNode, useRef } from 'react'

import { FilmColours } from '@/components/film-colours'
import { Cast, SimilarFilms, WhereToWatch } from '@/components/film-sections'
import { LightsDown } from '@/components/lights-down'
import { Poster } from '@/components/poster'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { Trailer } from '@/components/trailer'
import { formatEnd, formatRuntime } from '@/lib/format'
import { imageUrl } from '@/lib/image'
import { useNow } from '@/lib/use-now'
import { getFilm } from '@/server/films.functions'
import type { Film } from '@/server/tmdb/film'

export const Route = createFileRoute('/film/$filmId')({
  params: {
    parse: ({ filmId }) => ({ filmId: Number(filmId) }),
    stringify: ({ filmId }) => ({ filmId: String(filmId) }),
  },
  loader: ({ params: { filmId } }) => {
    if (!Number.isSafeInteger(filmId) || filmId < 1) throw notFound()
    return getFilm({ data: filmId })
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {}
    const { title, year, overview, backdrop } = loaderData.film
    return {
      meta: [
        { title: `${title}${year ? ` (${year})` : ''} | Movie Night` },
        ...(overview ? [{ name: 'description', content: overview }] : []),
        { property: 'og:title', content: title },
        ...(backdrop
          ? [{ property: 'og:image', content: imageUrl(backdrop, 'w1280') }]
          : []),
      ],
    }
  },
  component: FilmPage,
  pendingComponent: FilmPending,
})

function FilmPage() {
  const { film, region } = Route.useLoaderData()
  // A new film starts at the top with closed dialogs.
  return <FilmView key={film.id} film={film} region={region} />
}

function FilmView({ film, region }: { film: Film; region: string }) {
  const lightsDown = useRef<HTMLDialogElement>(null)
  return (
    <FilmColours poster={film.poster} className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <div
          className={`grid items-end gap-x-[clamp(1.5rem,4vw,4rem)] gap-y-7 gutter ${film.poster ? 'md:grid-cols-[auto_minmax(0,1fr)]' : 'pt-[18vh]'}`}
        >
          {film.poster && (
            <Poster
              poster={film.poster}
              sizes="(min-width: 768px) 45vw, 90vw"
              eager
              transitionId={film.id}
              className="aspect-4/5 w-full rounded-panel md:aspect-2/3 md:h-[min(78vh,50rem)] md:w-auto md:max-w-[44vw]"
            />
          )}
          <div>
            <h1 className="text-[clamp(3rem,8vw,8.5rem)] leading-[0.88] tracking-[-0.055em] [overflow-wrap:anywhere] hyphens-auto">
              {film.title}
            </h1>
            <p className="mt-7 max-w-[54ch] text-[clamp(1.125rem,1.6vw,1.375rem)] leading-[1.42] text-pretty">
              {film.overview ?? 'TMDB has no description of this film yet.'}
            </p>
            <button
              type="button"
              onClick={() => lightsDown.current?.showModal()}
              className="mt-7 min-h-14 rounded-button bg-film-ink px-7 font-bold text-film duration-150 hover:scale-103 active:scale-97 motion-safe:transition-transform"
            >
              Watch this tonight
            </button>
          </div>
        </div>
        <Facts film={film} />
        <div className="grid gap-[clamp(3rem,6vw,5rem)] rounded-t-panel bg-film-deep pt-[clamp(2rem,5vw,4rem)] pb-12 text-white">
          <div
            className={`grid gap-x-[clamp(1.5rem,5vw,5rem)] gap-y-12 gutter ${film.trailerKey ? 'lg:grid-cols-[3fr_2fr]' : ''}`}
          >
            {film.trailerKey && (
              <Trailer
                videoKey={film.trailerKey}
                title={film.title}
                image={film.backdrop}
              />
            )}
            <WhereToWatch availability={film.availability} region={region} />
          </div>
          <Cast cast={film.cast} />
          <SimilarFilms films={film.similar} />
        </div>
      </main>
      <div className="bg-film-deep text-white">
        <SiteFooter />
      </div>
      <LightsDown film={film} ref={lightsDown} />
    </FilmColours>
  )
}

function Facts({ film }: { film: Film }) {
  const now = useNow()
  return (
    <dl className="flex flex-wrap gap-x-9 gap-y-4 gutter py-9">
      {film.runtime && (
        <>
          <Fact label="Start now, ends at">
            {/* Filled in by the browser; the space is kept until then. */}
            <span className="inline-block min-w-[2.6em]">
              {now ? formatEnd(now, film.runtime) : '\u00a0'}
            </span>
          </Fact>
          <Fact label="Length">{formatRuntime(film.runtime)}</Fact>
        </>
      )}
      {film.year && <Fact label="Year">{film.year}</Fact>}
      {film.genres.length > 0 && (
        <Fact label={film.genres.length > 1 ? 'Genres' : 'Genre'}>
          {film.genres.slice(0, 3).join(', ')}
        </Fact>
      )}
      {film.rating && (
        <Fact label={`Rated by ${film.votes.toLocaleString('en')} people`}>
          {film.rating.toFixed(1)} of 10
        </Fact>
      )}
      {film.certification && (
        <Fact label="Age rating">{film.certification}</Fact>
      )}
      {film.collection && <Fact label="Part of">{film.collection.name}</Fact>}
      {film.crew.slice(0, 3).map((person) => (
        <Fact key={person.id} label={person.jobs.map(jobLabel).join(', ')}>
          {person.name}
        </Fact>
      ))}
    </dl>
  )
}

const jobLabel = (job: string) =>
  job === 'Original Music Composer' ? 'Music' : job

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className="text-[clamp(1.6rem,2.5vw,2.3rem)] leading-tight font-bold tracking-[-0.035em]">
        {children}
      </dd>
    </div>
  )
}

/** The shape of the page, in neutral colours, when TMDB takes longer. */
function FilmPending() {
  return (
    <FilmColours poster={null} className="min-h-dvh">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="gutter outline-none">
        <p role="status" className="sr-only">
          Loading the film
        </p>
        <div
          aria-hidden="true"
          className="grid items-end gap-x-[clamp(1.5rem,4vw,4rem)] gap-y-7 motion-safe:animate-pulse md:grid-cols-[auto_minmax(0,1fr)]"
        >
          <div className="aspect-4/5 w-full rounded-panel bg-white/10 md:aspect-2/3 md:h-[min(78vh,50rem)] md:w-auto" />
          <div className="grid gap-5">
            <div className="h-[clamp(3rem,8vw,8.5rem)] w-4/5 rounded-art bg-white/10" />
            <div className="h-24 max-w-[54ch] rounded-art bg-white/10" />
            <div className="h-14 w-52 rounded-button bg-white/10" />
          </div>
        </div>
      </main>
    </FilmColours>
  )
}
