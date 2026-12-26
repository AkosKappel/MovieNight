import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import {
  Building2,
  Clapperboard,
  Clock,
  Layers,
  type LucideIcon,
  SearchX,
  Sparkles,
  Tag,
  Tv,
  UserRound,
} from 'lucide-react'
import { type ReactNode, useEffect, useState } from 'react'

import { EndlessGrid } from '@/components/endless-grid'
import { SearchField } from '@/components/field'
import { FilmColours } from '@/components/film-colours'
import { GenreLinks } from '@/components/genre-links'
import { HomeSection } from '@/components/home-section'
import { Poster } from '@/components/poster'
import { useRefreshing } from '@/components/progress'
import { CardMarks } from '@/components/save-button'
import { Scroller } from '@/components/scroller'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { pageTitle, tab, tabRow } from '@/components/tabs'
import {
  cardGrid,
  cardSizes,
  StripCard,
  TitleCard,
  TitleLink,
} from '@/components/title-link'
import {
  PersonLink,
  sectionHeading,
  textLink,
} from '@/components/title-sections'
import { type Search, searchFilters, searchTypes } from '@/lib/browse'
import { formatRating } from '@/lib/format'
import { pageHead } from '@/lib/head'
import { imageUrl } from '@/lib/image'
import {
  forgetSearches,
  rememberSearch,
  useRecentSearches,
} from '@/lib/recent-searches'
import { m } from '@/paraglide/messages.js'
import { getTrending, searchAll } from '@/server/titles.functions'
import type { SearchResults } from '@/server/tmdb/lists'
import type { ListedTitle } from '@/server/tmdb/shared'

const TYPING_PAUSE_MS = 250

export const Route = createFileRoute('/search')({
  validateSearch: searchFilters,
  loaderDeps: ({ search }) => search,
  loader: async ({ deps: { q, type } }) =>
    q
      ? { results: await searchAll({ data: { q, type } }) }
      : { trending: await getTrending() },
  head: ({ match }) =>
    pageHead(
      match.search.q
        ? m.search_page_title({ query: match.search.q })
        : m.nav_search(),
    ),
  // A page in its place would take the field away while someone types.
  pendingMs: Number.POSITIVE_INFINITY,
  component: SearchPage,
})

const types: Record<
  'all' | NonNullable<Search['type']>,
  { name: () => string; Icon: LucideIcon }
> = {
  all: { name: m.search_all, Icon: Sparkles },
  film: { name: m.nav_films, Icon: Clapperboard },
  tv: { name: m.nav_tv, Icon: Tv },
  person: { name: m.people, Icon: UserRound },
  series: { name: m.search_series, Icon: Layers },
  studio: { name: m.search_studios, Icon: Building2 },
  keyword: { name: m.search_themes, Icon: Tag },
}

const kindAndYear = ({ kind, year }: ListedTitle) =>
  [kind === 'film' ? m.film() : m.tv_show(), year].filter(Boolean).join(', ')

function SearchPage() {
  const { q = '', type } = Route.useLoaderDeps()
  const { results, trending } = Route.useLoaderData()
  const navigate = useNavigate({ from: Route.fullPath })
  const loading = useRefreshing()
  const [text, setText] = useState(q)
  // The address can change from outside, such as by "back".
  const [known, setKnown] = useState(q)
  if (known !== q) {
    setKnown(q)
    if (text.trim() === known) setText(q)
  }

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
      <main id="main" tabIndex={-1} className="flex-1 pb-16 outline-none">
        <div className="gutter pt-4 pb-4">
          <h1 className={pageTitle}>{m.nav_search()}</h1>
          <search className="mt-6 block max-w-4xl">
            <form
              onSubmit={(event) => {
                event.preventDefault()
                rememberSearch(text)
              }}
            >
              <SearchField
                value={text}
                onChange={setText}
                label={m.search_label()}
                placeholder={m.search_placeholder()}
                busy={loading || text.trim() !== q}
                autoFocus
                maxLength={100}
                className="min-h-16 text-[1.375rem] tracking-tight sm:min-h-18 sm:text-[1.625rem]"
              />
            </form>
          </search>
        </div>
        {results ? (
          <>
            <nav aria-label={m.search_kinds()} className={`mb-8 ${tabRow}`}>
              {([undefined, ...searchTypes] as const).map((value) => {
                const { name, Icon } = types[value ?? 'all']
                return (
                  <Link
                    key={value ?? 'all'}
                    to="/search"
                    search={{ q, type: value }}
                    replace
                    resetScroll={false}
                    activeOptions={{
                      includeSearch: true,
                      explicitUndefined: true,
                    }}
                    className={tab}
                  >
                    <Icon />
                    {name()}
                  </Link>
                )
              })}
            </nav>
            <div
              onClickCapture={(event) =>
                (event.target as HTMLElement).closest('a') && rememberSearch(q)
              }
              className={`duration-200 motion-safe:transition-opacity ${loading ? 'opacity-50' : ''}`}
            >
              {type ? (
                <OneKind q={q} type={type} results={results} />
              ) : (
                <Everything q={q} results={results} />
              )}
            </div>
          </>
        ) : (
          <Start trending={trending ?? []} onChoose={setText} />
        )}
      </main>
      <SiteFooter />
    </div>
  )
}

/** Something to begin with, before anything is typed. */
function Start({
  trending,
  onChoose,
}: {
  trending: ListedTitle[]
  onChoose: (query: string) => void
}) {
  const recent = useRecentSearches()
  return (
    <div className="grid grid-cols-1 gap-14 pt-2">
      {recent.length > 0 && (
        <section aria-labelledby="recent" className="grid gap-3 gutter">
          <div className="flex items-center gap-x-5">
            <h2 id="recent" className="text-xl">
              {m.search_recent()}
            </h2>
            <button type="button" onClick={forgetSearches} className={textLink}>
              {m.search_forget()}
            </button>
          </div>
          <ul className="flex flex-wrap gap-2">
            {recent.map((query) => (
              <li key={query} className="max-w-full">
                <button
                  type="button"
                  onClick={() => onChoose(query)}
                  className="flex min-h-12 max-w-full items-center gap-2.5 rounded-full bg-chip px-5 font-bold duration-150 hover:bg-ground-ink hover:text-ground motion-safe:transition-colors"
                >
                  <Clock />
                  <span className="truncate">{query}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <HomeSection heading={m.home_trending()} titles={trending}>
        <Scroller label={m.home_trending()}>
          {trending.map((title) => (
            <StripCard key={`${title.kind}${title.id}`} title={title} />
          ))}
        </Scroller>
      </HomeSection>
      <section aria-labelledby="film-genres" className="grid gap-5 gutter">
        <h2 id="film-genres" className={sectionHeading}>
          {m.home_genres()}
        </h2>
        <GenreLinks kind="film" />
      </section>
      <section aria-labelledby="tv-genres" className="grid gap-5 gutter">
        <h2 id="tv-genres" className={sectionHeading}>
          {m.search_tv_genres()}
        </h2>
        <GenreLinks kind="tv" />
      </section>
    </div>
  )
}

function Nothing({ q, type }: { q: string; type?: Search['type'] }) {
  return (
    <div className="grid justify-items-start gap-4 gutter py-6">
      <SearchX className="size-12" />
      <h2 className={`${sectionHeading} [overflow-wrap:anywhere]`}>
        {m.search_empty({ query: q })}
      </h2>
      <p className="text-lg">{m.search_empty_hint()}</p>
      {type && (
        <Link to="/search" search={{ q }} replace className={textLink}>
          {m.search_everywhere()}
        </Link>
      )}
    </div>
  )
}

function Count({ count }: { count: number }) {
  return (
    <p role="status" className="sr-only">
      {m.search_count({ count })}
    </p>
  )
}

type Entry =
  | { type: 'title'; id: string; title: ListedTitle }
  | { type: 'person'; id: number; person: SearchResults['people'][number] }
  | { type: 'series'; id: number; series: SearchResults['series'][number] }
  | { type: 'subject'; id: number; subject: SearchResults['subjects'][number] }

const toPage = (results: SearchResults) => ({
  items: [
    ...results.titles.map((title) => ({
      ...{ type: 'title' as const, id: `${title.kind}${title.id}`, title },
    })),
    ...results.people.map((person) => ({
      ...{ type: 'person' as const, id: person.id, person },
    })),
    ...results.series.map((series) => ({
      ...{ type: 'series' as const, id: series.id, series },
    })),
    ...results.subjects.map((subject) => ({
      ...{ type: 'subject' as const, id: subject.id, subject },
    })),
  ] satisfies Entry[] as Entry[],
  hasMore: results.hasMore,
})

/** One kind of result, as far as the list goes. */
function OneKind({
  q,
  type,
  results,
}: {
  q: string
  type: NonNullable<Search['type']>
  results: SearchResults
}) {
  const first = toPage(results)
  if (first.items.length === 0) return <Nothing q={q} type={type} />
  return (
    <div className="gutter">
      <Count count={first.items.length} />
      <h2 className="sr-only">{types[type].name()}</h2>
      <EndlessGrid
        id={`search ${type} ${q}`}
        first={first}
        load={async (page) =>
          toPage(await searchAll({ data: { q, type, page } }))
        }
        keyOf={({ id }) => id}
        layout={
          type === 'person'
            ? 'people'
            : type === 'studio' || type === 'keyword'
              ? 'names'
              : 'cards'
        }
      >
        {(entry) => <Result entry={entry} />}
      </EndlessGrid>
    </div>
  )
}

function Result({ entry }: { entry: Entry }) {
  if (entry.type === 'title')
    return (
      <TitleCard
        title={entry.title}
        sizes={cardSizes}
        note={kindAndYear(entry.title)}
      />
    )
  if (entry.type === 'person') return <PersonLink person={entry.person} />
  if (entry.type === 'series') return <SeriesCard series={entry.series} />
  const { type, id, name, logo } = entry.subject
  return (
    <Link
      to="/films"
      search={{ [type]: id }}
      lang={type === 'keyword' ? 'en' : undefined}
      className="flex h-full min-h-18 items-center gap-4 rounded-art bg-chip px-5 py-3 text-xl leading-tight font-bold [overflow-wrap:anywhere] duration-150 hover:bg-ground-ink hover:text-ground motion-safe:transition-colors"
    >
      {logo ? (
        <img
          src={imageUrl(logo, 'w185')}
          alt=""
          loading="lazy"
          className="-ml-2 h-12 w-20 shrink-0 rounded-xl bg-white object-contain p-1.5"
        />
      ) : type === 'keyword' ? (
        <Tag />
      ) : (
        <Building2 />
      )}
      {name}
    </Link>
  )
}

function SeriesCard({ series }: { series: SearchResults['series'][number] }) {
  return (
    <Link
      to="/collection/$id"
      params={{ id: series.id }}
      className="group block h-full rounded-3xl"
    >
      <FilmColours
        poster={series.poster}
        className="h-full rounded-3xl p-2 duration-200 ease-settle group-hover:-translate-y-1 motion-safe:transition-transform"
      >
        <Poster
          poster={series.poster}
          sizes={cardSizes}
          className="aspect-2/3 w-full rounded-2xl"
        />
        <h3 className="flex gap-2 px-2 pt-3 pb-2 text-[1.2rem] [overflow-wrap:anywhere]">
          <Layers />
          {series.name}
        </h3>
      </FilmColours>
    </Link>
  )
}

function Everything({ q, results }: { q: string; results: SearchResults }) {
  const { titles, people, series } = results
  const count = titles.length + people.length + series.length
  if (count === 0) return <Nothing q={q} />
  const [best, ...others] = titles
  const more = (type: Search['type'], shown: number) =>
    // A full page of TMDB's answer; there is likely more of it.
    shown > 7 && (
      <Link
        to="/search"
        search={{ q, type }}
        resetScroll={false}
        className={textLink}
      >
        {m.search_more()}
      </Link>
    )
  return (
    <div className="grid grid-cols-1 gap-14">
      <Count count={count} />
      {best && <Best title={best} />}
      {people.length > 0 && (
        <Section heading={m.people()} more={more('person', people.length)}>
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
        </Section>
      )}
      {others.length > 0 && (
        <Section heading={m.search_titles()}>
          <ul className={`gutter ${cardGrid}`}>
            {others.map((title) => (
              <li key={`${title.kind}${title.id}`} className="reveal">
                <TitleCard
                  title={title}
                  sizes={cardSizes}
                  note={kindAndYear(title)}
                />
              </li>
            ))}
          </ul>
        </Section>
      )}
      {series.length > 0 && (
        <Section
          heading={m.search_series()}
          more={more('series', series.length)}
        >
          <ul className={`gutter ${cardGrid}`}>
            {series.map((one) => (
              <li key={one.id} className="reveal">
                <SeriesCard series={one} />
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  )
}

function Section({
  heading,
  more,
  children,
}: {
  heading: string
  more?: ReactNode
  children: ReactNode
}) {
  return (
    <section aria-label={heading} className="grid grid-cols-1 gap-5">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gutter">
        <h2 className={sectionHeading}>{heading}</h2>
        {more}
      </div>
      {children}
    </section>
  )
}

/** The first result, large and in its own colours. */
function Best({ title }: { title: ListedTitle }) {
  return (
    <article className="gutter">
      <FilmColours
        poster={title.poster}
        className="group relative flex items-center gap-[clamp(1rem,3vw,3rem)] rounded-panel p-3"
      >
        <Poster
          poster={title.poster}
          sizes="(min-width: 640px) 16rem, 38vw"
          eager
          className="aspect-2/3 w-[clamp(7.5rem,22vw,16rem)] shrink-0 rounded-art"
        />
        <div className="min-w-0 pr-3">
          <p className="mb-2 text-lg font-bold">{m.search_best()}</p>
          <h2 className="text-[clamp(1.75rem,5vw,5rem)] leading-[0.94] tracking-[-0.05em] [overflow-wrap:anywhere]">
            <TitleLink
              title={title}
              className="outline-none after:absolute after:inset-0 after:rounded-panel focus-visible:after:outline-3 focus-visible:after:outline-offset-3 focus-visible:after:outline-ground-ink"
            >
              {title.title}
            </TitleLink>
          </h2>
          <p className="mt-4 flex flex-wrap gap-x-5 text-[clamp(1.0625rem,1.8vw,1.5rem)] font-bold tracking-tight">
            {kindAndYear(title)}
            {title.rating && (
              <span>
                <span className="sr-only">{m.rated()} </span>
                {formatRating(title.rating)}
              </span>
            )}
          </p>
        </div>
        <CardMarks title={title} />
      </FilmColours>
    </article>
  )
}
