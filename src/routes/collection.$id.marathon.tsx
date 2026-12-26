import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import {
  CalendarDays,
  CalendarPlus,
  Coffee,
  Eye,
  Plus,
  Share2,
  X,
} from 'lucide-react'
import { Fragment, useEffect, useState } from 'react'

import { FilmColours } from '@/components/film-colours'
import { plainButton } from '@/components/library-page'
import { Poster } from '@/components/poster'
import { Select } from '@/components/select'
import { Subpage } from '@/components/subpage'
import { TimeSelect } from '@/components/time-select'
import { TitleLink } from '@/components/title-link'
import { textLink } from '@/components/title-sections'
import { Toggle } from '@/components/toggle'
import { addDays } from '@/lib/calendar'
import { toClock } from '@/lib/evening'
import { saveFile } from '@/lib/files'
import {
  capitalize,
  formatDate,
  formatRuntime,
  formatWeekday,
} from '@/lib/format'
import { pageHead } from '@/lib/head'
import {
  marathonSearch,
  momentOf,
  nextWeekend,
  pauses,
  planMarathon,
  type Showing,
  usualDay,
} from '@/lib/marathon'
import { share } from '@/lib/share'
import { showingsToCalendar } from '@/library/calendar'
import { hasSeen } from '@/library/faces'
import { today, useLibrary } from '@/library/library'
import { keyOf } from '@/library/types'
import { m } from '@/paraglide/messages.js'
import { getMarathon } from '@/server/titles.functions'

type Film = Awaited<ReturnType<typeof getMarathon>>['films'][number]
type Planned = Film & { runtime: number }

const DAYS_OFFERED = 14
/** The height of a film grows with its length, in pixels per minute. */
const SCALE = 1.35

export const Route = createFileRoute('/collection/$id/marathon')({
  validateSearch: marathonSearch,
  loader: ({ params: { id } }) => getMarathon({ data: id }),
  head: ({ loaderData }) =>
    loaderData
      ? pageHead(m.marathon_heading({ name: loaderData.name }), {
          path: `/collection/${loaderData.id}/marathon`,
          text: m.marathon_tile(),
        })
      : {},
  component: MarathonPage,
})

function MarathonPage() {
  const { id, name, poster, films } = Route.useLoaderData()
  const search = Route.useSearch()
  const { from = usualDay.from, to = usualDay.to } = search
  const { pause = usualDay.pause, skip = [] } = search
  const library = useLibrary()
  const navigate = useNavigate({ from: Route.fullPath })
  // Only the browser knows what day it is for the visitor.
  const [now, setNow] = useState<string>()
  useEffect(() => setNow(today()), [])
  const day = search.day ?? (now && nextWeekend(now))
  const change = (changes: Partial<typeof search>) =>
    navigate({
      search: (current) => ({ ...current, ...changes }),
      replace: true,
      resetScroll: false,
    })

  const known = films.filter((film): film is Planned => Boolean(film.runtime))
  const unknown = films.filter(({ runtime }) => !runtime)
  const chosen = known.filter(({ id }) => !skip.includes(id))
  const left = known.filter(({ id }) => skip.includes(id))
  const seen = library
    ? known.filter((film) => hasSeen(library, keyOf(film))).map(({ id }) => id)
    : []
  const onlyUnseen = seen.every((id) => skip.includes(id))
  const leaveOut = (ids: number[]) =>
    change({ skip: ids.length > 0 ? ids : undefined })

  const days = planMarathon(chosen, { from, to, pause })
  const showings = days.flat()
  const length = chosen.reduce((sum, { runtime }) => sum + runtime, 0)
  const summary = [
    m.count_films({ count: chosen.length }),
    formatRuntime(length),
    m.marathon_days({ count: days.length }),
  ].join(', ')

  return (
    <Subpage
      poster={poster}
      heading={m.marathon_heading({ name })}
      back={
        <Link to="/collection/$id" params={{ id }} className={textLink}>
          {name}
        </Link>
      }
      intro={
        chosen.length > 0 && (
          <p
            role="status"
            className="mt-4 text-[clamp(1.25rem,2.4vw,2rem)] leading-tight font-bold tracking-tight"
          >
            {summary}
          </p>
        )
      }
    >
      <div className="grid grid-cols-1 gap-4 gutter">
        <fieldset
          disabled={!day}
          aria-label={m.marathon_plan()}
          className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-3 rounded-panel bg-ground p-4 text-ground-ink sm:p-5"
        >
          {day && now && (
            <Select
              label={m.marathon_day()}
              value={day}
              Icon={CalendarDays}
              options={daysFrom(now, day).map((one) => ({
                value: one,
                label: dayName(one),
              }))}
              onChange={(value) => change({ day: value })}
            />
          )}
          <span className="flex flex-wrap items-center gap-2 font-bold">
            <span aria-hidden="true">{m.evening_from()}</span>
            <TimeSelect
              label={m.evening_from()}
              value={from}
              onChange={(value) => change({ from: value })}
            />
            <span aria-hidden="true">{m.evening_to()}</span>
            <TimeSelect
              label={m.evening_to()}
              value={to}
              onChange={(value) => change({ to: value })}
            />
          </span>
          <Select
            label={m.marathon_pause()}
            value={String(pause)}
            Icon={Coffee}
            options={pauses.map((minutes) => ({
              value: String(minutes),
              label: minutes
                ? m.marathon_pause_length({ length: formatRuntime(minutes) })
                : m.marathon_pause_none(),
            }))}
            onChange={(value) => change({ pause: Number(value) })}
          />
          {seen.length > 0 && (
            <Toggle
              on={onlyUnseen}
              onClick={() =>
                leaveOut(
                  onlyUnseen
                    ? skip.filter((id) => !seen.includes(id))
                    : [...new Set([...skip, ...seen])],
                )
              }
            >
              <Eye className="mr-2.5" />
              {m.marathon_unseen()}
            </Toggle>
          )}
        </fieldset>
        {chosen.length === 0 && (
          <p className="py-6 text-2xl font-bold">{m.marathon_empty()}</p>
        )}
        {day && chosen.length > 0 && (
          <>
            <ol
              aria-label={m.marathon_plan()}
              className="grid gap-x-3 gap-y-10 pt-4 sm:grid-cols-[repeat(auto-fit,minmax(20rem,1fr))]"
            >
              {days.map((list, i) => (
                <li
                  key={list[0].film.id}
                  className={days.length === 1 ? 'max-w-3xl' : ''}
                >
                  <h2 className="mb-4 text-[clamp(1.5rem,2.4vw,2.125rem)]">
                    {dayName(addDays(day, i))}
                  </h2>
                  <Day
                    showings={list}
                    pause={pause}
                    onLeave={(id) => leaveOut([...skip, id])}
                  />
                </li>
              ))}
            </ol>
            <div className="mt-6 flex flex-wrap gap-2 text-ground-ink">
              <button
                type="button"
                className={plainButton}
                onClick={() =>
                  saveFile(
                    new Blob(
                      [
                        showingsToCalendar(
                          showings.map(({ film, start, end }) => ({
                            ...{ id: film.id, title: film.title },
                            start: momentOf(day, start),
                            end: momentOf(day, end),
                          })),
                        ),
                      ],
                      { type: 'text/calendar' },
                    ),
                    'movie-night-marathon.ics',
                  )
                }
              >
                <CalendarPlus />
                {m.marathon_calendar()}
              </button>
              <button
                type="button"
                className={plainButton}
                onClick={() => {
                  const url = new URL(window.location.href)
                  // The day the plan is for, also when it was not chosen.
                  url.searchParams.set('day', day)
                  share({
                    text: `${m.marathon_heading({ name })}\n${summary}`,
                    url: url.href,
                  })
                }}
              >
                <Share2 />
                {m.marathon_share()}
              </button>
            </div>
          </>
        )}
      </div>
      {left.length > 0 && (
        <section aria-labelledby="left" className="grid gap-4 gutter">
          <h2 id="left" className="text-2xl">
            {m.marathon_left()}
          </h2>
          <ul className="flex flex-wrap gap-2 text-ground-ink">
            {left.map((film) => (
              <li key={film.id}>
                <button
                  type="button"
                  aria-label={m.marathon_back({ title: film.title })}
                  onClick={() => leaveOut(skip.filter((id) => id !== film.id))}
                  className={`${plainButton} text-left`}
                >
                  <Plus />
                  {film.title}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {unknown.length > 0 && (
        <section aria-labelledby="unknown" className="grid gap-3 gutter">
          <h2 id="unknown" className="text-2xl">
            {m.marathon_unknown()}
          </h2>
          <ul className="flex flex-wrap gap-x-6">
            {unknown.map((film) => (
              <li key={film.id}>
                <TitleLink title={film} className={textLink}>
                  {film.title}
                </TitleLink>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Subpage>
  )
}

function Day({
  showings,
  pause,
  onLeave,
}: {
  showings: Showing<Planned>[]
  pause: number
  onLeave: (id: number) => void
}) {
  return (
    <ol className="grid gap-1.5">
      {showings.map(({ film, start, end }, i) => (
        <Fragment key={film.id}>
          {i > 0 && pause > 0 && (
            <li className="flex items-center gap-2 py-1 pl-4 text-white/85">
              <Coffee className="size-4.5" />
              {m.marathon_break({ length: formatRuntime(pause) })}
            </li>
          )}
          <li>
            <FilmColours
              poster={film.poster}
              className="relative flex gap-4 rounded-panel p-2.5"
              style={{ minHeight: film.runtime * SCALE }}
            >
              <Poster
                poster={film.poster}
                sizes="8rem"
                className="aspect-2/3 w-[clamp(5.5rem,26%,8rem)] shrink-0 self-start rounded-art"
              />
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 py-1.5">
                <div>
                  <p className="text-[clamp(1.75rem,2.6vw,2.5rem)] leading-none font-bold tracking-[-0.045em] tabular-nums">
                    {toClock(start)}
                  </p>
                  <h3 className="mt-2 pr-11 text-[1.35rem] leading-[1.05] [overflow-wrap:anywhere]">
                    <TitleLink
                      title={film}
                      className="decoration-2 underline-offset-4 hover:underline"
                    >
                      {film.title}
                    </TitleLink>
                  </h3>
                </div>
                <p className="leading-tight">
                  {formatRuntime(film.runtime)}
                  <strong className="block">
                    {m.evening_ends({ time: toClock(end) })}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                aria-label={m.marathon_leave({ title: film.title })}
                title={m.marathon_leave({ title: film.title })}
                onClick={() => onLeave(film.id)}
                className="absolute top-2 right-2 grid size-11 place-items-center rounded-full hover:bg-film-ink hover:text-film"
              >
                <X />
              </button>
            </FilmColours>
          </li>
        </Fragment>
      ))}
    </ol>
  )
}

const dayName = (day: string) =>
  `${capitalize(formatWeekday(day))}, ${formatDate(day)}`

/** The next two weeks, and the day chosen if it lies elsewhere. */
function daysFrom(now: string, chosen: string) {
  const days = Array.from({ length: DAYS_OFFERED }, (_, i) => addDays(now, i))
  return days.includes(chosen) ? days : [...days, chosen].sort()
}
