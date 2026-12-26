import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { CalendarDays, ChartColumn, Play } from 'lucide-react'
import type { ReactNode } from 'react'
import { z } from 'zod'

import { Columns, Rows } from '@/components/bars'
import { Empty, LibraryPage, mainButton } from '@/components/library-page'
import { Select } from '@/components/select'
import { factLink } from '@/components/title-page'
import { genres } from '@/lib/browse'
import { formatMonth, formatRating, intlLocale } from '@/lib/format'
import { pageHead } from '@/lib/head'
import { statistics, yearsOf } from '@/library/statistics'
import { type Key, type Library, refOf } from '@/library/types'
import { m } from '@/paraglide/messages.js'

const GENRES_SHOWN = 10
/** More columns than this are too narrow for their labels on a phone. */
const LABELLED = 12

export const Route = createFileRoute('/library/statistics')({
  validateSearch: z.object({
    year: z.number().int().min(1870).max(2200).optional().catch(undefined),
  }),
  head: () => pageHead(m.statistics()),
  component: StatisticsPage,
})

function StatisticsPage() {
  return (
    <LibraryPage heading={m.statistics()}>
      {(library) => <Statistics library={library} />}
    </LibraryPage>
  )
}

function Statistics({ library }: { library: Library }) {
  const { year } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const years = yearsOf(library)
  const data = statistics(library, year ? String(year) : undefined)
  if (library.viewings.size === 0 && data.episodes === 0) {
    return (
      <Empty
        Icon={ChartColumn}
        action={
          <Link to="/library/data" className={mainButton}>
            {m.letterboxd_import()}
          </Link>
        }
      >
        {m.statistics_empty()}
      </Empty>
    )
  }
  const figures = [
    [data.titles, m.statistics_titles({ count: data.titles })],
    [data.episodes, m.statistics_episodes({ count: data.episodes })],
    [
      data.minutes && m.unit_hours({ count: Math.round(data.minutes / 60) }),
      m.statistics_time(),
    ],
    [data.average && formatRating(data.average), m.statistics_average()],
  ].filter(([figure]) => figure)
  const narrow = data.periods.length > LABELLED
  return (
    <div className="grid grid-cols-1 gap-14 gutter">
      <div className="grid justify-items-start gap-8">
        {years.length > 0 && (
          <Select
            label={m.statistics_period()}
            value={year ? String(year) : ''}
            Icon={CalendarDays}
            options={[
              { value: '', label: m.statistics_all_time() },
              ...years.map((one) => ({ value: `${one}`, label: `${one}` })),
            ]}
            chosen={year !== undefined}
            onChange={(value) =>
              navigate({
                search: { year: value ? Number(value) : undefined },
                replace: true,
              })
            }
          />
        )}
        {(year ?? years[0]) && (
          <Link
            to="/library/year"
            search={{ year: Number(year ?? years[0]) }}
            className={mainButton}
          >
            <Play />
            {m.year_play({ year: String(year ?? years[0]) })}
          </Link>
        )}
        <dl className="flex flex-wrap gap-x-14 gap-y-7">
          {figures.map(([figure, name]) => (
            <div key={name} className="flex flex-col-reverse justify-end">
              <dt className="text-lg">{name}</dt>
              <dd className="text-[clamp(3rem,7vw,6.5rem)] leading-[0.95] font-bold tracking-[-0.055em]">
                {figure}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      {data.periods.length > 1 && (
        <Chart heading={year ? m.statistics_months() : m.statistics_years()}>
          {(label) => (
            <Columns
              label={label}
              bars={data.periods.map(({ period, count }, i) => ({
                id: period,
                name: year ? formatMonth(period) : period,
                label: year
                  ? shortMonth(period)
                  : narrow
                    ? i % Math.ceil(data.periods.length / 6) === 0
                      ? period
                      : '\u00a0'
                    : period,
                count,
              }))}
            />
          )}
        </Chart>
      )}
      <div className="grid items-start gap-x-16 gap-y-14 lg:grid-cols-2">
        {data.average && (
          <Chart heading={m.statistics_ratings()}>
            {(label) => (
              <Columns
                label={label}
                bars={data.ratings.map(({ rating, count }) => ({
                  ...{ id: rating, label: rating, count },
                }))}
              />
            )}
          </Chart>
        )}
        {data.decades.length > 1 && (
          <Chart heading={m.statistics_decades()}>
            {(label) => (
              <Columns
                label={label}
                bars={data.decades.map(({ decade, count }) => ({
                  id: decade,
                  label: `’${String(decade).slice(2)}`,
                  name: m.statistics_decade({ decade: String(decade) }),
                  count,
                }))}
              />
            )}
          </Chart>
        )}
        {data.genres.length > 0 && (
          <Chart heading={m.fact_genres()}>
            {(label) => (
              <Rows
                label={label}
                bars={data.genres
                  .slice(0, GENRES_SHOWN)
                  .map(([key, count]) => ({
                    id: key,
                    label: genreLabel(key),
                    count,
                  }))}
              />
            )}
          </Chart>
        )}
        {data.makers.length > 0 && (
          <Chart heading={m.statistics_makers()}>
            {(label) => (
              <Rows
                label={label}
                bars={data.makers.map(({ id, name, count }) => ({
                  id,
                  label: (
                    <Link to="/person/$id" params={{ id }} className={factLink}>
                      {name}
                    </Link>
                  ),
                  count,
                }))}
              />
            )}
          </Chart>
        )}
      </div>
    </div>
  )
}

function Chart({
  heading,
  children,
}: {
  heading: string
  children: (label: string) => ReactNode
}) {
  return (
    <section className="grid max-w-6xl gap-6">
      <h2 className="text-[clamp(1.5rem,2.4vw,2.125rem)]">{heading}</h2>
      {children(heading)}
    </section>
  )
}

function genreLabel(key: Key) {
  const { kind, id } = refOf(key)
  return (
    <Link
      to={kind === 'film' ? '/films' : '/tv'}
      search={{ genre: id }}
      className={factLink}
    >
      {genres[kind][id]?.() ?? id}
      {kind === 'tv' && ` (${m.nav_tv()})`}
    </Link>
  )
}

const shortMonth = (month: string) =>
  new Date(`${month}-01T00:00`).toLocaleDateString(intlLocale(), {
    month: 'narrow',
  })
