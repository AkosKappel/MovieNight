import { createFileRoute, Link } from '@tanstack/react-router'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Share2,
  X,
} from 'lucide-react'
import { type CSSProperties, useEffect, useState } from 'react'
import { z } from 'zod'

import { FilmColours } from '@/components/film-colours'
import { Empty, LibraryPage, mainButton } from '@/components/library-page'
import { Poster } from '@/components/poster'
import { SiteFooter } from '@/components/site-footer'
import { TitleLink } from '@/components/title-link'
import { genres } from '@/lib/browse'
import {
  capitalize,
  formatMonth,
  formatRuntime,
  formatWeekday,
  regionName,
} from '@/lib/format'
import { pageHead } from '@/lib/head'
import { shareYearPage } from '@/lib/picture'
import { useLibrary } from '@/library/library'
import { yearsOf } from '@/library/statistics'
import { refOf, type StoredTitle } from '@/library/types'
import { type YearStory, yearStory } from '@/library/year'
import { m } from '@/paraglide/messages.js'

const CARDS = 3
const NAMES = 3
const COUNTRIES = 6

export const Route = createFileRoute('/library/year')({
  validateSearch: z.object({
    year: z.number().int().min(1870).max(2200).optional().catch(undefined),
  }),
  head: () => pageHead(m.statistics()),
  component: YearPage,
})

interface Page {
  id: string
  figure: string
  label: string
  lines: string[]
  /** The first one gives the page its colours. */
  titles: StoredTitle[]
}

function YearPage() {
  const library = useLibrary()
  const { year: wanted } = Route.useSearch()
  const year = wanted ?? Number((library && yearsOf(library)[0]) || 0)
  const story = library && year > 0 ? yearStory(library, year) : null
  if (story)
    return <Story key={year} year={year} pages={pagesOf(story, year)} />
  return (
    <LibraryPage heading={year ? m.year_title({ year }) : m.statistics()}>
      {() => (
        <Empty
          Icon={CalendarDays}
          action={
            <Link to="/library/seen" className={mainButton}>
              {m.seen()}
            </Link>
          }
        >
          {year ? m.year_empty({ year }) : m.statistics_empty()}
        </Empty>
      )}
    </LibraryPage>
  )
}

/** The pages there is something to say on. */
function pagesOf(story: YearStory, year: number): Page[] {
  const { titles, month, maker, best, countries, oldest, newest } = story
  const hours = Math.round(story.minutes / 60)
  const days = Math.floor(story.minutes / 60 / 24)
  const [longest] = story.byLength
  const [genre, ...others] = story.genres.map((key) => {
    const { kind, id } = refOf(key)
    return genres[kind][id]?.() ?? ''
  })
  const start = {
    figure: String(titles.length),
    label: m.year_start({ count: titles.length }),
  }
  const told: (Page | false | null | undefined | 0)[] = [
    {
      ...{ id: 'start', ...start },
      lines: [],
      titles: titles.toReversed(),
    },
    hours > 0 && {
      ...{ id: 'hours', figure: String(hours) },
      label: m.year_hours({ count: hours }),
      lines: [
        days > 0 ? m.year_days({ count: days }) : '',
        longest?.runtime
          ? m.year_longest({
              title: longest.title,
              length: formatRuntime(longest.runtime),
            })
          : '',
      ],
      titles: story.byLength,
    },
    month && {
      id: 'month',
      figure: capitalize(
        formatMonth(month.period).replace(/[\s.]*\d{4}[\s.]*/, ''),
      ),
      label: m.year_month(),
      lines: [
        m.count_viewings({ count: month.count }),
        story.weekday === undefined
          ? ''
          : // The first of January 2023 was a Sunday.
            m.year_weekday({
              day: formatWeekday(`2023-01-0${story.weekday + 1}`),
            }),
      ],
      titles: month.titles,
    },
    Boolean(genre) && {
      ...{ id: 'genre', figure: genre },
      label: m.year_genre(),
      lines: others.length
        ? [m.year_then({ names: others.slice(0, NAMES).join(', ') })]
        : [],
      titles: story.genreTitles,
    },
    maker && {
      ...{ id: 'maker', figure: maker.name },
      label: m.year_maker(),
      lines: maker.titles.map(({ title }) => title),
      titles: maker.titles,
    },
    best.length > 0 && {
      ...{ id: 'best', figure: best[0].title.title },
      label: m.year_best(),
      lines: best
        .slice(1)
        .map(({ title, rating }) => `${title.title}, ${rating}`),
      titles: best.map(({ title }) => title),
    },
    countries.length > 1 && {
      ...{ id: 'world', figure: String(countries.length) },
      label: m.year_world({ count: countries.length }),
      lines: [
        countries
          .slice(0, COUNTRIES)
          .map(({ code }) => regionName(code))
          .join(', '),
      ],
      // One from each, the rarest first.
      titles: [...new Set(countries.toReversed().map(({ films }) => films[0]))],
    },
    oldest?.year &&
      newest?.year &&
      newest.year > oldest.year && {
        ...{ id: 'span', figure: String(newest.year - oldest.year) },
        label: m.year_span({ count: newest.year - oldest.year }),
        lines: [oldest, newest].map(({ title, year }) => `${title}, ${year}`),
        titles: [oldest, newest],
      },
  ]
  const pages = told.filter((page): page is Page => Boolean(page))
  return [
    ...pages,
    {
      ...{ id: 'end', figure: String(year), label: m.footer_claim() },
      lines: pages
        .slice(0, 6)
        .map(({ figure, label }) =>
          /^\d+$/.test(figure) ? `${figure} ${label}` : `${label}: ${figure}`,
        ),
      titles: best.length > 0 ? best.map(({ title }) => title) : titles,
    },
  ]
}

function Story({ year, pages }: { year: number; pages: Page[] }) {
  const [at, setAt] = useState(0)
  const page = pages[at]
  const last = at === pages.length - 1
  const lines = page.lines.filter(Boolean)
  const heading = m.year_title({ year: String(year) })
  useEffect(() => {
    const turn = ({ key, target }: KeyboardEvent) => {
      if ((target as HTMLElement).closest('input, select, textarea')) return
      const step = { ArrowRight: 1, ArrowLeft: -1 }[key]
      if (step) {
        setAt((old) => Math.min(Math.max(old + step, 0), pages.length - 1))
      }
    }
    addEventListener('keydown', turn)
    return () => removeEventListener('keydown', turn)
  }, [pages.length])
  const cards = page.titles.filter(({ poster }) => poster).slice(0, CARDS)
  const round =
    'grid size-14 place-items-center rounded-full inset-ring-2 inset-ring-current/45 hover:inset-ring-current disabled:invisible'
  return (
    <FilmColours page poster={cards[0]?.poster ?? null}>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto grid min-h-dvh max-w-[112rem] grid-rows-[auto_1fr_auto] gap-5 overflow-hidden gutter py-5 outline-none"
      >
        <div className="grid gap-3">
          <div aria-hidden="true" className="flex gap-1.5">
            {pages.map(({ id }, i) => (
              <span
                key={id}
                className={`h-1.5 flex-1 rounded-full bg-current duration-300 motion-safe:transition-opacity ${i <= at ? '' : 'opacity-25'}`}
              />
            ))}
          </div>
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-xl tracking-tight">{heading}</h1>
            <Link
              to="/library/statistics"
              aria-label={m.close()}
              className="grid size-12 place-items-center rounded-full hover:bg-film-ink hover:text-film"
            >
              <X />
            </Link>
          </div>
        </div>
        <section
          key={page.id}
          aria-live="polite"
          className="grid min-h-0 content-center items-center gap-x-10 gap-y-8 lg:grid-cols-2"
        >
          <p className="sr-only">
            {m.year_page({ number: at + 1, total: pages.length })}
          </p>
          <Cards titles={cards} />
          <div className="year-text min-w-0 lg:order-first">
            <h2 className="flex flex-col-reverse gap-3">
              <span
                className={`${sizeOf(page.figure)} leading-[0.86] tracking-[-0.06em] text-balance [overflow-wrap:anywhere]`}
              >
                {page.figure}
              </span>
              {/^\d+$/.test(page.figure) ? null : (
                <span className="text-[clamp(1.35rem,2.4vw,2.125rem)] leading-tight">
                  {page.label}
                </span>
              )}
            </h2>
            {/^\d+$/.test(page.figure) && (
              <p className="mt-3 max-w-[22ch] text-[clamp(1.35rem,2.4vw,2.125rem)] leading-tight font-bold tracking-tight text-balance">
                {page.label}
              </p>
            )}
            {lines.length > 0 && (
              <ul className="mt-6 grid max-w-[48ch] gap-1 text-[clamp(1.0625rem,1.5vw,1.375rem)] leading-snug">
                {lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
          </div>
        </section>
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            aria-label={m.year_previous()}
            disabled={at === 0}
            onClick={() => setAt(at - 1)}
            className={round}
          >
            <ChevronLeft />
          </button>
          <button
            type="button"
            onClick={() =>
              shareYearPage({
                ...{ heading, figure: page.figure, label: page.label, lines },
                posters: cards.map(({ poster }) => poster),
              })
            }
            className="flex min-h-14 items-center gap-2.5 rounded-button px-6 font-bold whitespace-nowrap inset-ring-2 inset-ring-current/45 hover:inset-ring-current max-sm:px-4 max-sm:text-sm"
          >
            <Share2 />
            {m.share_picture()}
          </button>
          <button
            type="button"
            aria-label={last ? m.year_again() : m.year_next()}
            onClick={() => setAt(last ? 0 : at + 1)}
            className="grid size-14 place-items-center rounded-full bg-film-ink text-film"
          >
            {last ? <RotateCcw /> : <ChevronRight />}
          </button>
        </div>
      </main>
      <div className="bg-film-deep text-white">
        <SiteFooter edge={false} />
      </div>
    </FilmColours>
  )
}

/** Posters like a hand of cards. */
function Cards({ titles }: { titles: StoredTitle[] }) {
  const middle = (titles.length - 1) / 2
  return (
    <ul className="flex justify-center py-6">
      {titles.map((title, i) => (
        <li
          key={title.key}
          className="year-card relative w-[clamp(7rem,min(34vw,26vh),20rem)] not-first:-ml-[clamp(2rem,8vw,5rem)]"
          style={
            {
              '--i': i,
              zIndex: titles.length - i,
              rotate: `${(i - middle) * 7}deg`,
              translate: `0 ${Math.abs(i - middle) * 1}rem`,
            } as CSSProperties
          }
        >
          <TitleLink title={title}>
            <Poster
              poster={title.poster}
              sizes="(min-width: 1024px) 20rem, 34vw"
              eager
              className="aspect-2/3 w-full rounded-art shadow-2xl"
            />
            <span className="sr-only">{title.title}</span>
          </TitleLink>
        </li>
      ))}
    </ul>
  )
}

/** Numbers fill the page; long names have to share it. */
const sizeOf = (figure: string) =>
  figure.length <= 3
    ? 'text-[clamp(7rem,24vw,21rem)]'
    : figure.length === 4
      ? 'text-[clamp(6rem,16vw,14rem)]'
      : figure.length <= 12
        ? 'text-[clamp(3.5rem,11vw,10rem)]'
        : 'text-[clamp(2.75rem,7vw,6.5rem)]'
