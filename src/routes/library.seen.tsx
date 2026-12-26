import { createFileRoute, Link } from '@tanstack/react-router'
import { Eye } from 'lucide-react'

import { FilmColours } from '@/components/film-colours'
import { useGrowing } from '@/components/growing'
import { Empty, LibraryPage, mainButton } from '@/components/library-page'
import { Poster } from '@/components/poster'
import { TitleLink } from '@/components/title-link'
import { capitalize, formatDate, formatMonth } from '@/lib/format'
import { pageHead } from '@/lib/head'
import type { Library, Viewing } from '@/library/types'
import { m } from '@/paraglide/messages.js'

/** Added each time the end comes near, because a diary can hold thousands. */
const VIEWINGS_ADDED = 60

export const Route = createFileRoute('/library/seen')({
  head: () => pageHead(m.seen()),
  component: SeenPage,
})

function SeenPage() {
  return (
    <LibraryPage heading={m.seen()}>
      {(library) => <Diary library={library} />}
    </LibraryPage>
  )
}

function Diary({ library }: { library: Library }) {
  const viewings = [...library.viewings.values()]
    .flat()
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
  const { shown, end } = useGrowing(viewings, VIEWINGS_ADDED)
  const months = Map.groupBy(shown, ({ date }) => date?.slice(0, 7) ?? null)
  if (viewings.length === 0) {
    return (
      <Empty
        Icon={Eye}
        action={
          <Link to="/library/data" className={mainButton}>
            {m.letterboxd_import()}
          </Link>
        }
      >
        {m.seen_empty()}
      </Empty>
    )
  }
  return (
    <div className="grid grid-cols-1 gap-12 gutter">
      <p>{m.count_viewings({ count: viewings.length })}</p>
      {[...months].map(([month, list]) => (
        <section
          key={month}
          aria-labelledby={`month-${month}`}
          className="offscreen grid items-start gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]"
        >
          <h2
            id={`month-${month}`}
            className="text-[clamp(1.75rem,3vw,2.75rem)] lg:sticky lg:top-22"
          >
            {month ? capitalize(formatMonth(month)) : m.seen_undated()}
          </h2>
          <ol className="grid gap-2.5">
            {list.map((viewing) => (
              <Row key={viewing.id} viewing={viewing} library={library} />
            ))}
          </ol>
        </section>
      ))}
      {end}
    </div>
  )
}

function Row({ viewing, library }: { viewing: Viewing; library: Library }) {
  const title = library.titles.get(viewing.key)
  const rating = library.entries.get(viewing.key)?.rating
  if (!title) return null
  return (
    <li>
      <FilmColours
        poster={title.poster}
        className="relative flex items-center gap-4 rounded-3xl p-2 pr-5"
      >
        <Poster
          poster={title.poster}
          sizes="5rem"
          className="aspect-square w-20 shrink-0 rounded-2xl"
        />
        <div className="min-w-0 flex-1 py-1">
          <h3 className="text-[clamp(1.15rem,1.8vw,1.6rem)] leading-[1.05] tracking-tight [overflow-wrap:anywhere]">
            <TitleLink
              title={title}
              className="outline-none after:absolute after:inset-0 after:rounded-3xl focus-visible:after:outline-3 focus-visible:after:outline-offset-3 focus-visible:after:outline-ground-ink"
            >
              {title.title}
            </TitleLink>
          </h3>
          <p>{viewing.date ? formatDate(viewing.date) : title.year}</p>
          {viewing.note && (
            <p className="mt-1 line-clamp-3 max-w-[70ch] whitespace-pre-line">
              {viewing.note}
            </p>
          )}
        </div>
        {rating && (
          <p className="text-3xl font-bold tracking-tight">
            <span className="sr-only">{m.your_rating()} </span>
            {rating}
          </p>
        )}
      </FilmColours>
    </li>
  )
}
