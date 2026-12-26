import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { FilmColours } from '@/components/film-colours'
import { GenreLinks } from '@/components/genre-links'
import { LoadMore } from '@/components/load-more'
import { Poster } from '@/components/poster'
import { Scroller } from '@/components/scroller'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { cardGrid, cardSizes, TitleCard } from '@/components/title-link'
import { PersonLink, sectionHeading } from '@/components/title-sections'
import { MAX_PAGES, searchFilters, searchTypes } from '@/lib/browse'
import { pageHead } from '@/lib/head'
import { imageUrl } from '@/lib/image'
import { m } from '@/paraglide/messages.js'
import { searchAll } from '@/server/titles.functions'
import type { SearchResults } from '@/server/tmdb/lists'

const TYPING_PAUSE_MS = 250

export const Route = createFileRoute('/search')({
  validateSearch: searchFilters,
  loaderDeps: ({ search }) => search,
  loader: ({ deps: { q, ...rest } }) =>
    q ? searchAll({ data: { q, ...rest } }) : null,
  head: ({ match }) =>
    pageHead(
      match.search.q
        ? m.search_page_title({ query: match.search.q })
        : m.nav_search(),
    ),
  component: SearchPage,
})

const typeNames = {
  all: m.search_all,
  film: m.nav_films,
  tv: m.nav_tv,
  person: m.people,
  series: m.search_series,
  studio: m.search_studios,
  keyword: m.search_themes,
}

function SearchPage() {
  const { q = '', type, pages = 1 } = Route.useLoaderDeps()
  const results = Route.useLoaderData()
  const navigate = useNavigate({ from: Route.fullPath })
  const [text, setText] = useState(q)

  // The address follows the typing. The router drops answers that come too late.
  useEffect(() => {
    if (text.trim() === q) return
    const timer = setTimeout(
      () =>
        navigate({
          search: (current) => ({
            type: current.type,
            q: text.trim() || undefined,
          }),
          replace: true,
          resetScroll: false,
        }),
      TYPING_PAUSE_MS,
    )
    return () => clearTimeout(timer)
  }, [text, q, navigate])

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex-1 pb-12 outline-none">
        <h1 className="sr-only">{m.nav_search()}</h1>
        <search className="block gutter pt-4 pb-8">
          <input
            type="search"
            aria-label={m.search_label()}
            placeholder={m.search_placeholder()}
            // biome-ignore lint/a11y/noAutofocus: the page exists to type here
            autoFocus
            autoComplete="off"
            maxLength={100}
            value={text}
            onChange={(event) => setText(event.target.value)}
            className="w-full rounded-panel bg-chip px-[clamp(1.25rem,3vw,2.5rem)] py-[clamp(1rem,2.4vw,2rem)] text-[clamp(1.75rem,6.5vw,6rem)] leading-none font-bold tracking-[-0.05em] placeholder:text-ground-ink/60"
          />
        </search>
        {results ? (
          <>
            <nav
              aria-label={m.search_kinds()}
              className="-mt-3 flex [scrollbar-width:none] gap-x-6 overflow-x-auto gutter pb-7"
            >
              {([undefined, ...searchTypes] as const).map((value) => (
                <Link
                  key={value ?? 'all'}
                  to="/search"
                  search={{ q, type: value }}
                  replace
                  activeOptions={{
                    includeSearch: true,
                    explicitUndefined: true,
                  }}
                  className="flex min-h-11 shrink-0 items-center text-lg font-bold decoration-3 underline-offset-8 hover:underline aria-[current=page]:underline"
                >
                  {typeNames[value ?? 'all']()}
                </Link>
              ))}
            </nav>
            <Results query={q} results={results} />
            {results.hasMore && pages < MAX_PAGES && (
              <LoadMore
                onClick={() =>
                  navigate({
                    search: { q, type, pages: pages + 1 },
                    replace: true,
                    resetScroll: false,
                  })
                }
              />
            )}
          </>
        ) : (
          <div className="grid gap-10 gutter">
            <section aria-labelledby="film-genres" className="grid gap-4">
              <h2 id="film-genres" className="text-xl">
                {m.home_genres()}
              </h2>
              <GenreLinks kind="film" />
            </section>
            <section aria-labelledby="tv-genres" className="grid gap-4">
              <h2 id="tv-genres" className="text-xl">
                {m.search_tv_genres()}
              </h2>
              <GenreLinks kind="tv" />
            </section>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}

function Results({
  query,
  results: { titles, people, series, subjects },
}: {
  query: string
  results: SearchResults
}) {
  const count = titles.length + people.length + series.length + subjects.length
  return (
    <div className="grid grid-cols-1 gap-12">
      <p role="status" className="sr-only">
        {m.search_count({ count })}
      </p>
      {count === 0 && (
        <div className="grid gap-3 gutter">
          <h2 className={`${sectionHeading} [overflow-wrap:anywhere]`}>
            {m.search_empty({ query })}
          </h2>
          <p className="text-lg">{m.search_empty_hint()}</p>
        </div>
      )}
      {titles.length > 0 && (
        <section aria-labelledby="titles" className="grid gap-5 gutter">
          <h2 id="titles" className={sectionHeading}>
            {m.search_titles()}
          </h2>
          <ul className={cardGrid}>
            {titles.map((title) => (
              <li key={`${title.kind}${title.id}`}>
                <TitleCard
                  title={title}
                  sizes={cardSizes}
                  note={[
                    title.kind === 'film' ? m.film() : m.tv_show(),
                    title.year,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
      {people.length > 0 && (
        <section aria-labelledby="people" className="grid gap-5">
          <h2 id="people" className={`gutter ${sectionHeading}`}>
            {m.people()}
          </h2>
          <Scroller label={m.people()}>
            {people.map((person) => (
              <li
                key={person.id}
                className="w-[clamp(8.25rem,13vw,11.5rem)] snap-start leading-tight"
              >
                <PersonLink person={person} />
              </li>
            ))}
          </Scroller>
        </section>
      )}
      {series.length > 0 && (
        <section aria-labelledby="series" className="grid gap-5 gutter">
          <h2 id="series" className={sectionHeading}>
            {m.search_series()}
          </h2>
          <ul className={cardGrid}>
            {series.map(({ id, name, poster }) => (
              <li key={id}>
                <Link
                  to="/collection/$id"
                  params={{ id }}
                  className="group block h-full rounded-3xl"
                >
                  <FilmColours
                    poster={poster}
                    className="h-full rounded-3xl p-2 duration-200 ease-settle group-hover:-translate-y-1 motion-safe:transition-transform"
                  >
                    <Poster
                      poster={poster}
                      sizes={cardSizes}
                      className="aspect-2/3 w-full rounded-2xl"
                    />
                    <h3 className="px-2 pt-3 pb-2 text-[1.2rem] [overflow-wrap:anywhere]">
                      {name}
                    </h3>
                  </FilmColours>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {subjects.length > 0 && (
        <ul
          lang={subjects[0].type === 'keyword' ? 'en' : undefined}
          className="flex flex-wrap gap-2 gutter"
        >
          {subjects.map(({ type, id, name, logo }) => (
            <li key={id}>
              <Link
                to="/films"
                search={{ [type]: id }}
                className="flex min-h-14 items-center gap-4 rounded-art bg-chip px-5 text-xl font-bold hover:bg-ground-ink hover:text-ground"
              >
                {logo && (
                  <img
                    src={imageUrl(logo, 'w185')}
                    alt=""
                    loading="lazy"
                    className="-ml-2 h-10 w-20 rounded-lg bg-white object-contain p-1.5"
                  />
                )}
                {name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
