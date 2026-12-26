import {
  createFileRoute,
  Link,
  useHydrated,
  useNavigate,
} from '@tanstack/react-router'
import { type ReactNode, useEffect, useState } from 'react'

import { DoubleBill, EveningPending } from '@/components/double-bill'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { ThreePicks } from '@/components/three-picks'
import { textLink } from '@/components/title-sections'
import {
  BREAK_MINUTES,
  DEFAULT_LENGTH,
  defaultEvening,
  eveningSearch,
  minutesBetween,
  SHORTEST,
} from '@/lib/evening'
import { formatRuntime } from '@/lib/format'
import { pageHead } from '@/lib/head'
import { fitsMood, type MoodName, moodNames, moods } from '@/lib/moods'
import { useLibrary } from '@/library/library'
import type { Library } from '@/library/types'
import { m } from '@/paraglide/messages.js'
import { getEvening } from '@/server/titles.functions'
import type { Candidate, Drop } from '@/server/tmdb/evening'

const DOUBLE_LENGTH = 270
const SHORTEST_SECOND = 80

type EveningSearch = typeof eveningSearch._output

/** From start to end; the visitor's clock is not needed for the usual length. */
const lengthOf = ({ from, to, plan }: EveningSearch) =>
  from && to
    ? minutesBetween(from, to)
    : plan === 'double'
      ? DOUBLE_LENGTH
      : DEFAULT_LENGTH

export const Route = createFileRoute('/tonight')({
  validateSearch: eveningSearch,
  loaderDeps: ({ search }) => ({
    mood: search.mood,
    anywhere: search.anywhere,
    minutes:
      search.plan === 'double'
        ? Math.max(lengthOf(search) - BREAK_MINUTES - SHORTEST_SECOND, 1)
        : Math.max(lengthOf(search), 1),
  }),
  loader: ({ deps }) => getEvening({ data: deps }),
  head: () =>
    pageHead(m.evening_title(), { path: '/tonight', text: m.evening_intro() }),
  component: TonightPage,
})

function TonightPage() {
  const search = Route.useSearch()
  const { mood, anywhere, saved, plan, first } = search
  const { pool, relax, hasServices } = Route.useLoaderData()
  const library = useLibrary()
  const navigate = useNavigate({ from: Route.fullPath })
  const hydrated = useHydrated()
  // Only the browser knows what time it is for the visitor.
  const [usual, setUsual] = useState<{ from: string; to: string }>()
  useEffect(() => {
    setUsual(
      defaultEvening(
        new Date(),
        plan === 'double' ? DOUBLE_LENGTH : DEFAULT_LENGTH,
      ),
    )
  }, [plan])
  const from = search.from ?? usual?.from ?? ''
  const to = search.to ?? usual?.to ?? ''
  const minutes = lengthOf(search)
  const change = (changes: Partial<EveningSearch>) =>
    navigate({
      search: (current) => ({ ...current, ...changes }),
      replace: true,
      resetScroll: false,
    })

  const films = saved && library ? fromWatchlist(library, minutes, mood) : pool
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main
        id="main"
        tabIndex={-1}
        className="grid flex-1 grid-cols-1 content-start gap-9 pb-16 outline-none"
      >
        <div className="gutter pt-4">
          <h1 className="text-[clamp(2.75rem,8vw,7.5rem)] leading-[0.9] tracking-[-0.055em]">
            {m.evening_title()}
          </h1>
          <fieldset
            disabled={!hydrated}
            aria-label={m.evening_plan()}
            className="mt-7 grid gap-5"
          >
            <div className="flex flex-wrap items-center gap-2 text-[clamp(1.0625rem,2.4vw,2rem)] font-bold tracking-tight sm:gap-3">
              <Time
                label={m.evening_from()}
                value={from}
                onChange={(value) => change({ from: value, to })}
              />
              <Time
                label={m.evening_to()}
                value={to}
                onChange={(value) => change({ from, to: value })}
              />
              {from && (
                <span className="text-lg font-medium">
                  {formatRuntime(minutes)}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Toggle
                on={plan !== 'double'}
                onClick={() =>
                  change({
                    plan: undefined,
                    first: undefined,
                    from: undefined,
                    to: undefined,
                  })
                }
              >
                {m.evening_one()}
              </Toggle>
              <Toggle
                on={plan === 'double'}
                onClick={() =>
                  change({ plan: 'double', from: undefined, to: undefined })
                }
              >
                {m.double_title()}
              </Toggle>
            </div>
            <div className="-mx-(--gutter) flex [scrollbar-width:none] gap-2 overflow-x-auto px-(--gutter) py-1 *:shrink-0 sm:flex-wrap">
              <Toggle on={!mood} onClick={() => change({ mood: undefined })}>
                {m.mood_any()}
              </Toggle>
              {moodNames.map((name) => (
                <Toggle
                  key={name}
                  on={mood === name}
                  onClick={() =>
                    change({ mood: mood === name ? undefined : name })
                  }
                >
                  {moods[name].label()}
                </Toggle>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {hasServices ? (
                <Toggle
                  on={!anywhere}
                  onClick={() =>
                    change({ anywhere: anywhere ? undefined : true })
                  }
                >
                  {m.filter_my_services()}
                </Toggle>
              ) : (
                <Link to="/settings" className={textLink}>
                  {m.filter_choose_services()}
                </Link>
              )}
              {plan !== 'double' && (
                <Toggle
                  on={saved === true}
                  onClick={() => change({ saved: saved ? undefined : true })}
                >
                  {m.evening_from_watchlist()}
                </Toggle>
              )}
            </div>
          </fieldset>
        </div>
        {library === undefined || !from ? (
          <EveningPending count={plan === 'double' ? 2 : 3} />
        ) : minutes < SHORTEST ? (
          <Message>{m.evening_too_short()}</Message>
        ) : plan === 'double' ? (
          <DoubleBill
            key={first}
            pool={pool}
            library={library}
            start={from}
            {...{ first, minutes, mood, anywhere }}
          />
        ) : films.length === 0 ? (
          saved ? (
            <Message>{m.evening_watchlist_none()}</Message>
          ) : (
            <Message>
              {m.evening_none()}
              <span className="mt-5 flex flex-wrap gap-2 text-base tracking-normal">
                {relax.map(({ drop, total }) => (
                  <Toggle
                    key={drop}
                    on
                    onClick={() => change(drops[drop](from))}
                  >
                    {dropNames[drop]({ count: total })}
                  </Toggle>
                ))}
              </span>
            </Message>
          )
        ) : (
          <ThreePicks
            key={[mood, anywhere, saved, minutes].join()}
            pool={films}
            library={library}
            start={from}
          />
        )}
        {pool.length > 0 && !anywhere && hasServices && (
          <p className="gutter text-sm">{m.justwatch()}</p>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}

const drops: Record<Drop, (from: string) => Partial<EveningSearch>> = {
  mood: () => ({ mood: undefined }),
  services: () => ({ anywhere: true }),
  time: () => ({ from: undefined, to: undefined }),
}
const dropNames: Record<Drop, (input: { count: number }) => string> = {
  mood: m.relax_mood,
  services: m.relax_services,
  time: m.relax_time,
}

/** Films from the watchlist that fit; their votes are not known, so they count as many. */
const fromWatchlist = (
  library: Library,
  minutes: number,
  mood: MoodName | undefined,
) =>
  [...library.entries.values()].flatMap(
    ({ key, watchlistedAt }): Candidate | Candidate[] => {
      const film = library.titles.get(key)
      return watchlistedAt &&
        film?.kind === 'film' &&
        film.runtime &&
        film.runtime <= minutes &&
        fitsMood(film.genres ?? [], mood)
        ? { ...film, genres: film.genres ?? [], votes: 10_000 }
        : []
    },
  )

function Message({ children }: { children: ReactNode }) {
  return (
    <div className="gutter py-8 text-2xl leading-snug font-bold tracking-tight">
      <div className="max-w-[44ch] text-pretty">{children}</div>
    </div>
  )
}

function Time({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="flex items-center gap-2 sm:gap-3">
      {label}
      <input
        type="time"
        step={300}
        value={value}
        onChange={(event) => event.target.value && onChange(event.target.value)}
        className="min-h-14 rounded-button bg-chip px-3 sm:px-4"
      />
    </label>
  )
}

function Toggle({
  on,
  onClick,
  children,
}: {
  on: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className="min-h-12 rounded-button bg-chip px-5 font-bold aria-pressed:bg-ground-ink aria-pressed:text-ground"
    >
      {children}
    </button>
  )
}
