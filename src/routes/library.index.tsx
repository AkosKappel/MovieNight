import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { ArrowUpDown, Bookmark, CalendarPlus, Clapperboard } from 'lucide-react'
import { z } from 'zod'

import {
  Empty,
  LibraryPage,
  mainButton,
  plainButton,
  titlesOf,
} from '@/components/library-page'
import { Scroller } from '@/components/scroller'
import { Select } from '@/components/select'
import { cardSizes, TitleCard } from '@/components/title-link'
import { sectionHeading } from '@/components/title-sections'
import { VirtualGrid } from '@/components/virtual-grid'
import { ContinueCard, showsToContinue } from '@/components/your-title'
import { saveFile } from '@/lib/files'
import { byName, formatRuntime } from '@/lib/format'
import { pageHead } from '@/lib/head'
import { toCalendar, upcoming } from '@/library/calendar'
import { today } from '@/library/library'
import type { Library, StoredTitle } from '@/library/types'
import { m } from '@/paraglide/messages.js'

const sorts = {
  added: m.sort_added,
  shortest: m.sort_shortest,
  rating: m.list_top_rated,
  newest: m.sort_newest,
  title: m.sort_title,
}
type Sort = keyof typeof sorts

export const Route = createFileRoute('/library/')({
  validateSearch: z.object({
    kind: z.enum(['film', 'tv']).optional().catch(undefined),
    sort: z
      .enum(['shortest', 'rating', 'newest', 'title'])
      .optional()
      .catch(undefined),
  }),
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
  const { kind, sort = 'added' } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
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
  const shown = saved
    .filter((title) => !kind || title.kind === kind)
    .sort(orders[sort])
  const minutes = shown.reduce(
    (sum, title) => sum + (title.kind === 'film' ? (title.runtime ?? 0) : 0),
    0,
  )
  const running = showsToContinue(library)
  const coming = upcoming(
    [...new Set([...saved, ...running.map(({ title }) => title)])],
    today(),
  )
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
            <p className="w-full pr-4 sm:mr-auto sm:w-auto">
              {m.count_titles({ count: shown.length })}
              {minutes > 0 &&
                `, ${m.watchlist_films_last({ time: formatRuntime(minutes) })}`}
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
                navigate({
                  search: (current) => ({
                    ...current,
                    kind: (value || undefined) as typeof kind,
                  }),
                  replace: true,
                })
              }
            />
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
                navigate({
                  search: (current) => ({
                    ...current,
                    sort:
                      value === 'added'
                        ? undefined
                        : (value as Exclude<Sort, 'added'>),
                  }),
                  replace: true,
                })
              }
            />
          </div>
          {coming.length > 0 && (
            <button
              type="button"
              className={`justify-self-start ${plainButton}`}
              onClick={() =>
                saveFile(
                  new Blob([toCalendar(coming)], { type: 'text/calendar' }),
                  'movie-night.ics',
                )
              }
            >
              <CalendarPlus />
              {m.calendar_save({ count: coming.length })}
            </button>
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
