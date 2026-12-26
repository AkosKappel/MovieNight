import { createFileRoute, Link } from '@tanstack/react-router'

import { FilmColours } from '@/components/film-colours'
import { Poster } from '@/components/poster'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getTrending } from '@/server/films.functions'
import type { ListedFilm } from '@/server/tmdb/film'

export const Route = createFileRoute('/')({
  loader: () => getTrending(),
  component: HomePage,
})

function HomePage() {
  const films = Route.useLoaderData()
  return (
    <>
      <div className="flex h-dvh max-h-[72rem] min-h-160 flex-col">
        <SiteHeader />
        <main
          id="main"
          tabIndex={-1}
          className="flex min-h-0 flex-1 flex-col outline-none"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 gutter pb-4">
            <h1 className="text-[clamp(1.75rem,3.4vw,3.25rem)]">
              What are we watching tonight?
            </h1>
            <p>Popular this week</p>
          </div>
          <ul className="flex min-h-0 flex-1 snap-x snap-mandatory [scrollbar-width:none] gap-2.5 overflow-x-auto px-4 pb-3 lg:mx-auto lg:w-full lg:max-w-[112rem] lg:overflow-visible lg:px-2.5">
            {films.map((film) => (
              <FilmPanel key={film.id} film={film} />
            ))}
          </ul>
        </main>
      </div>
      <SiteFooter />
    </>
  )
}

function FilmPanel({ film }: { film: ListedFilm }) {
  return (
    <li className="flex shrink-0 basis-[calc(100vw-3rem)] snap-center duration-500 ease-settle motion-safe:transition-[flex-grow] sm:basis-96 lg:min-w-0 lg:shrink lg:grow lg:basis-0 lg:focus-within:grow-[1.4] lg:hover:grow-[1.4]">
      <FilmColours
        poster={film.poster}
        className="group relative flex w-full flex-col rounded-panel"
      >
        <Poster
          poster={film.poster}
          sizes="(min-width: 1024px) 45vw, (min-width: 640px) 24rem, 90vw"
          eager
          transitionId={film.id}
          className="m-3 mb-0 min-h-0 w-[calc(100%-1.5rem)] flex-1 rounded-art"
        />
        <div className="grid gap-2.5 p-5 sm:p-6">
          <h2 className="text-[clamp(2rem,3.1vw,3.25rem)] leading-[0.98]">
            <Link
              to="/film/$filmId"
              params={{ filmId: film.id }}
              className="outline-none after:absolute after:inset-0 after:rounded-panel focus-visible:after:outline-3 focus-visible:after:-outline-offset-8"
            >
              {film.title}
            </Link>
          </h2>
          {film.overview && (
            <p className="line-clamp-2 max-w-[48ch]">{film.overview}</p>
          )}
          <div className="mt-1 flex items-center justify-between gap-4">
            <p className="text-2xl font-bold tracking-tight">{film.year}</p>
            <span
              aria-hidden="true"
              className="flex min-h-12 items-center rounded-button bg-film-ink px-6 font-bold text-film duration-150 group-hover:scale-103 group-active:scale-97 motion-safe:transition-transform"
            >
              See the film
            </span>
          </div>
        </div>
      </FilmColours>
    </li>
  )
}
