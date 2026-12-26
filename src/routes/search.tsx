import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { z } from 'zod'

import { GenreLinks } from '@/components/genre-links'
import { Scroller } from '@/components/scroller'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { cardGrid, cardSizes, TitleCard } from '@/components/title-link'
import { PersonLink, sectionHeading } from '@/components/title-sections'
import { pageHead } from '@/lib/head'
import { m } from '@/paraglide/messages.js'
import { searchAll } from '@/server/titles.functions'
import type { SearchResults } from '@/server/tmdb/lists'

const TYPING_PAUSE_MS = 250

export const Route = createFileRoute('/search')({
  // A film can be called 1917, which the router reads as a number.
  validateSearch: z.object({
    q: z.coerce.string().trim().max(100).optional().catch(undefined),
  }),
  loaderDeps: ({ search }) => search,
  loader: ({ deps: { q } }) => (q ? searchAll({ data: q }) : null),
  head: ({ match }) =>
    pageHead(
      match.search.q
        ? m.search_page_title({ query: match.search.q })
        : m.nav_search(),
    ),
  component: SearchPage,
})

function SearchPage() {
  const { q = '' } = Route.useLoaderDeps()
  const results = Route.useLoaderData()
  const navigate = useNavigate({ from: Route.fullPath })
  const [text, setText] = useState(q)

  // The address follows the typing. The router drops answers that come too late.
  useEffect(() => {
    if (text.trim() === q) return
    const timer = setTimeout(
      () =>
        navigate({
          search: { q: text.trim() || undefined },
          replace: true,
          viewTransition: false,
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
          <Results query={q} results={results} />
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
  results: { titles, people },
}: {
  query: string
  results: SearchResults
}) {
  const count = titles.length + people.length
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
    </div>
  )
}
