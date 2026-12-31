import { createFileRoute, Link } from '@tanstack/react-router'
import { CalendarDays, CalendarPlus } from 'lucide-react'

import { FilmColours } from '@/components/film-colours'
import {
  Empty,
  LibraryPage,
  mainButton,
  plainButton,
} from '@/components/library-page'
import { Poster } from '@/components/poster'
import {
  cardGrid,
  cardSizes,
  TitleCard,
  TitleLink,
} from '@/components/title-link'
import { saveFile } from '@/lib/files'
import {
  capitalize,
  formatDaysUntil,
  formatMonth,
  formatWeekday,
} from '@/lib/format'
import { pageHead } from '@/lib/head'
import {
  awaited,
  type Expected,
  filmsOfFollowed,
  toCalendar,
  undated,
  upcoming,
} from '@/library/calendar'
import { today } from '@/library/library'
import type { Library } from '@/library/types'
import { m } from '@/paraglide/messages.js'

export const Route = createFileRoute('/library/coming')({
  head: () => pageHead(m.coming_title()),
  component: ComingPage,
})

const monthHeading = 'text-[clamp(1.75rem,3vw,2.75rem)] lg:sticky lg:top-22'

function ComingPage() {
  return (
    <LibraryPage heading={m.coming_title()}>
      {(library) => <Coming library={library} />}
    </LibraryPage>
  )
}

function Coming({ library }: { library: Library }) {
  const day = today()
  const titles = awaited(library)
  const dated = upcoming<Expected>(
    [...titles, ...filmsOfFollowed(library)],
    day,
  )
  const open = undated(titles)
  if (dated.length === 0 && open.length === 0) {
    return (
      <Empty
        Icon={CalendarDays}
        action={
          <Link
            to="/films"
            search={{ list: 'upcoming' }}
            className={mainButton}
          >
            {m.coming_browse()}
          </Link>
        }
      >
        {m.coming_empty()}
      </Empty>
    )
  }
  const months = Map.groupBy(dated, ({ date }) => date?.slice(0, 7) ?? '')
  return (
    <div className="grid grid-cols-1 gap-12 gutter">
      {dated.length > 0 && (
        <button
          type="button"
          className={`justify-self-start ${plainButton}`}
          onClick={() =>
            saveFile(
              new Blob([toCalendar(dated)], { type: 'text/calendar' }),
              'movie-night.ics',
            )
          }
        >
          <CalendarPlus />
          {m.calendar_save({ count: dated.length })}
        </button>
      )}
      {[...months].map(([month, list]) => (
        <section
          key={month}
          aria-labelledby={`month-${month}`}
          className="grid items-start gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]"
        >
          <h2 id={`month-${month}`} className={monthHeading}>
            {capitalize(formatMonth(month))}
          </h2>
          <ol className="grid gap-2.5">
            {list.map((title) => (
              <Row key={title.key} title={title} today={day} />
            ))}
          </ol>
        </section>
      ))}
      {open.length > 0 && (
        <section aria-labelledby="undated" className="grid gap-5">
          <h2 id="undated" className={monthHeading}>
            {m.coming_undated()}
          </h2>
          <ul className={cardGrid}>
            {open.map((title) => (
              <li key={title.key}>
                <TitleCard title={title} sizes={cardSizes} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

function Row({ title, today }: { title: Expected; today: string }) {
  const { date = '', nextEpisode, followed } = title
  const day = (date ?? '').slice(0, 10)
  return (
    <li>
      <TitleLink title={title} className="group block rounded-3xl">
        <FilmColours
          poster={title.poster}
          className="grid grid-cols-[4.5rem_auto_minmax(0,1fr)] items-center gap-x-4 rounded-3xl p-2 pr-5 duration-200 ease-settle group-hover:translate-x-1 motion-safe:transition-transform sm:grid-cols-[6rem_auto_minmax(0,1fr)_auto] sm:gap-x-6"
        >
          <time dateTime={day} className="grid text-center leading-none">
            <span className="text-[clamp(2.5rem,5vw,4rem)] leading-[0.9] font-bold tracking-[-0.06em] tabular-nums">
              {Number(day.slice(8))}
            </span>
            <span className="mt-1.5">{formatWeekday(day)}</span>
          </time>
          <Poster
            poster={title.poster}
            sizes="5rem"
            className="aspect-2/3 w-16 rounded-2xl sm:w-20"
          />
          <span className="min-w-0">
            <span className="line-clamp-2 text-[clamp(1.25rem,2vw,1.75rem)] leading-[1.05] font-bold tracking-tight">
              {title.title}
            </span>
            <span className="mt-1 block text-balance">
              {nextEpisode
                ? m.coming_episode({
                    season: nextEpisode.season,
                    episode: nextEpisode.number,
                  })
                : followed
                  ? m.coming_followed({ names: followed.join(', ') })
                  : m.coming_release()}
            </span>
            <span className="mt-1 block font-bold sm:hidden">
              {formatDaysUntil(day, today)}
            </span>
          </span>
          <span className="text-xl font-bold tracking-tight max-sm:hidden">
            {formatDaysUntil(day, today)}
          </span>
        </FilmColours>
      </TitleLink>
    </li>
  )
}
