import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import {
  ArrowUpDown,
  Bookmark,
  Clapperboard,
  Shapes,
  Tv,
  X,
} from 'lucide-react'
import { z } from 'zod'

import { serviceOptions } from '@/components/browse-page'
import {
  Empty,
  LibraryPage,
  mainButton,
  titlesOf,
} from '@/components/library-page'
import { Scroller } from '@/components/scroller'
import { Select } from '@/components/select'
import { cardSizes, TitleCard } from '@/components/title-link'
import { sectionHeading } from '@/components/title-sections'
import { VirtualGrid } from '@/components/virtual-grid'
import { ContinueCard, showsToContinue } from '@/components/your-title'
import { genreFilter, genresOf } from '@/lib/browse'
import { byName, formatRuntime } from '@/lib/format'
import { pageHead } from '@/lib/head'
import type { Library, StoredTitle } from '@/library/types'
import { genresAmong, narrow } from '@/library/watchlist'
import { m } from '@/paraglide/messages.js'
import { getMyServices } from '@/server/titles.functions'

const sorts = {
  added: m.sort_added,
  shortest: m.sort_shortest,
  rating: m.list_top_rated,
  newest: m.sort_newest,
  title: m.sort_title,
}
type Sort = keyof typeof sorts

const id = z.number().int().positive()

export const Route = createFileRoute('/library/')({
  validateSearch: z.object({
    kind: z.enum(['film', 'tv']).optional().catch(undefined),
    genre: z
      .union([id, z.array(id).min(1)])
      .optional()
      .catch(undefined),
    services: z.array(id).min(1).optional().catch(undefined),
    sort: z
      .enum(['shortest', 'rating', 'newest', 'title'])
      .optional()
      .catch(undefined),
  }),
  // The list itself is in the browser and opens without an answer.
  loader: () => getMyServices().catch((): number[] => []),
  // Filters change the address, not the answer. Saving the settings asks again.
  staleTime: 5 * 60_000,
  head: () => pageHead(m.watchlist()),
  component: WatchlistPage,
})

function WatchlistPage() {
  return (
    <LibraryPage heading={m.watchlist()}>
      {(library) => <Watchlist library={library} />}
    </LibraryPage>
  )
}

function Watchlist({ library }: { library: Library }) {
  const { sort = 'added', ...filters } = Route.useSearch()
  const { kind, services } = filters
  const mine = Route.useLoaderData()
  const navigate = useNavigate({ from: Route.fullPath })
  const change = (changed: Partial<ReturnType<typeof Route.useSearch>>) =>
    navigate({
      search: (current) => ({ ...current, ...changed }),
      replace: true,
      resetScroll: false,
    })
  const addedAt = ({ key }: StoredTitle) =>
    library.entries.get(key)?.watchlistedAt ?? ''
  const saved = titlesOf(
    library,
    [...library.entries.values()].flatMap(({ key, watchlistedAt }) =>
      watchlistedAt ? key : [],
    ),
  )
  const orders: Record<Sort, (a: StoredTitle, b: StoredTitle) => number> = {
    added: (a, b) => addedAt(b).localeCompare(addedAt(a)),
    shortest: (a, b) => (a.runtime ?? 9999) - (b.runtime ?? 9999),
    rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0),
    newest: (a, b) => (b.year ?? 9999) - (a.year ?? 9999),
    title: (a, b) => byName({ name: a.title }, { name: b.title }),
  }
  const genres = genresOf(filters)
  const shown = narrow(saved, { kind, genres, services }).sort(orders[sort])
  // Those of the chosen kind, and what is chosen already, so that it can be taken back.
  const genreOptions = [...genresAmong(saved)]
    .filter(
      ([id]) =>
        genres.includes(id) || narrow(saved, { kind, genres: [id] }).length > 0,
    )
    .map(([id, label]) => ({ value: `${id}`, label, name: label }))
    .sort(byName)
  const available = new Map(
    saved.flatMap(({ streams = [] }) =>
      streams.flatMap(({ id, name }) =>
        mine.includes(id) ? [[id, { id, name, logo: null }]] : [],
      ),
    ),
  )
  const serviceChoices = serviceOptions(
    { available: [...available.values()].sort(byName), mine },
    services,
  )
  const narrowed = Boolean(kind || genres.length > 0 || services)
  const minutes = shown.reduce(
    (sum, title) => sum + (title.kind === 'film' ? (title.runtime ?? 0) : 0),
    0,
  )
  const running = showsToContinue(library)
  return (
    <div className="grid grid-cols-1 gap-12">
      {running.length > 0 && (
        <section aria-labelledby="continue" className="grid gap-5">
          <h2 id="continue" className={`gutter ${sectionHeading}`}>
            {m.library_continue()}
          </h2>
          <Scroller label={m.library_continue()}>
            {running.map((show) => (
              <ContinueCard key={show.title.key} show={show} />
            ))}
          </Scroller>
        </section>
      )}
      {saved.length === 0 ? (
        <Empty
          Icon={Bookmark}
          action={
            <Link to="/films" className={mainButton}>
              {m.watchlist_browse()}
            </Link>
          }
        >
          {m.watchlist_empty()}
        </Empty>
      ) : (
        <div className="grid gap-6 gutter">
          <div className="flex flex-wrap items-center gap-2">
            <p role="status" className="w-full">
              {m.count_titles({ count: shown.length })}
              {minutes > 0 &&
                `, ${m.watchlist_films_last({ time: formatRuntime(minutes) })}`}
              {services && `. ${m.justwatch()}`}
            </p>
            <Select
              label={m.library_kind()}
              value={kind ?? ''}
              options={[
                { value: '', label: m.search_titles() },
                { value: 'film', label: m.nav_films() },
                { value: 'tv', label: m.nav_tv() },
              ]}
              Icon={Clapperboard}
              chosen={kind !== undefined}
              onChange={(value) =>
                change({ kind: (value || undefined) as typeof kind })
              }
            />
            {genreOptions.length > 0 && (
              <Select
                label={m.filter_genre()}
                value={genres.map(String)}
                summary={(names) => names || m.filter_genre_any()}
                options={genreOptions}
                Icon={Shapes}
                chosen={genres.length > 0}
                onChange={(values: string[]) =>
                  change({
                    genre: genreFilter(
                      values.map(Number).sort((a, b) => a - b),
                    ),
                  })
                }
              />
            )}
            {serviceChoices.length > 0 ? (
              <Select
                label={m.filter_service()}
                value={`${services ?? ''}`}
                options={[
                  { value: '', label: m.filter_service_any() },
                  ...serviceChoices.map(({ value, label }) => ({
                    value: `${value}`,
                    label,
                  })),
                ]}
                Icon={Tv}
                chosen={services !== undefined}
                onChange={(value) =>
                  change({
                    services: value ? value.split(',').map(Number) : undefined,
                  })
                }
              />
            ) : (
              <Link
                to="/settings"
                className="flex min-h-12 items-center px-3 font-bold underline decoration-2 underline-offset-4"
              >
                {m.filter_choose_services()}
              </Link>
            )}
            <Select
              label={m.sort()}
              value={sort}
              options={Object.entries(sorts).map(([value, label]) => ({
                value,
                label: label(),
              }))}
              Icon={ArrowUpDown}
              chosen={sort !== 'added'}
              onChange={(value) =>
                change({
                  sort:
                    value === 'added'
                      ? undefined
                      : (value as Exclude<Sort, 'added'>),
                })
              }
            />
            {narrowed && (
              <button
                type="button"
                onClick={() =>
                  change({
                    kind: undefined,
                    genre: undefined,
                    services: undefined,
                  })
                }
                className="flex min-h-12 items-center gap-2 rounded-button px-3 font-bold hover:bg-chip"
              >
                <X />
                {m.filter_clear()}
              </button>
            )}
          </div>
          {shown.length === 0 && (
            <p className="py-8 text-2xl font-bold tracking-tight">
              {m.browse_empty()}
            </p>
          )}
          <VirtualGrid items={shown} keyOf={({ key }) => key}>
            {(title) => (
              <TitleCard
                title={title}
                sizes={cardSizes}
                note={
                  title.runtime
                    ? [title.year, formatRuntime(title.runtime)]
                        .filter(Boolean)
                        .join(', ')
                    : undefined
                }
              />
            )}
          </VirtualGrid>
        </div>
      )}
    </div>
  )
}
