import {
  createFileRoute,
  Link,
  useHydrated,
  useNavigate,
} from '@tanstack/react-router'
import { type ComponentProps, type ReactNode, useEffect, useState } from 'react'

import { DoubleBill, EveningPending } from '@/components/double-bill'
import { Scroller } from '@/components/scroller'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { ThreePicks } from '@/components/three-picks'
import { TimeSelect } from '@/components/time-select'
import { sectionHeading, textLink } from '@/components/title-sections'
import { chip, Toggle } from '@/components/toggle'
import { ContinueCard, showsToContinue } from '@/components/your-title'
import type { Kind } from '@/lib/browse'
import {
  BREAK_MINUTES,
  DEFAULT_LENGTH,
  defaultEvening,
  episodesThatFit,
  eveningSearch,
  minutesBetween,
  SHORTEST,
  SHORTEST_EPISODES,
} from '@/lib/evening'
import { formatRuntime } from '@/lib/format'
import { pageHead } from '@/lib/head'
import { fitsMood, type MoodName, moodNames, moods, ruleOf } from '@/lib/moods'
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
    kind: search.plan === 'show' ? ('tv' as const) : undefined,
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
  const { pool, relax, services } = Route.useLoaderData()
  const hasServices = services.length > 0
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
  const kind: Kind = plan === 'show' ? 'tv' : 'film'
  const change = (changes: Partial<EveningSearch>) =>
    navigate({
      search: (current) => ({ ...current, ...changes }),
      replace: true,
      resetScroll: false,
    })
  // The usual length depends on the plan.
  const planned = (next: EveningSearch['plan']) =>
    change({
      plan: next,
      first: undefined,
      from: undefined,
      to: undefined,
      mood: ruleOf(next === 'show' ? 'tv' : 'film', mood) && mood,
    })

  const films =
    saved && library
      ? fromWatchlist(library, kind, minutes, mood, anywhere ? [] : services)
      : pool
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
            className="mt-7 grid gap-5 lg:flex lg:flex-wrap lg:items-center lg:gap-x-8"
          >
            <div className="flex flex-wrap items-center gap-2 text-[clamp(1.0625rem,2.4vw,1.5rem)] font-bold tracking-tight sm:gap-3">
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
              <span className="text-lg font-medium">
                {formatRuntime(minutes)}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Toggle on={!plan} onClick={() => planned(undefined)}>
                {m.evening_one()}
              </Toggle>
              <Toggle on={plan === 'double'} onClick={() => planned('double')}>
                {m.double_title()}
              </Toggle>
              <Toggle on={plan === 'show'} onClick={() => planned('show')}>
                {m.evening_show()}
              </Toggle>
              <Link to="/room" className={chip}>
                {m.room_title()}
              </Link>
              <Link to="/marathon" className={chip}>
                {m.marathon_title()}
              </Link>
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
            <div className="-mx-(--gutter) flex [scrollbar-width:none] gap-2 overflow-x-auto px-(--gutter) py-1 *:shrink-0 sm:flex-wrap">
              <Toggle on={!mood} onClick={() => change({ mood: undefined })}>
                {m.mood_any()}
              </Toggle>
              {moodNames
                .filter((name) => ruleOf(kind, name))
                .map((name) => (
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
          </fieldset>
        </div>
        {library && kind === 'tv' && (
          <GoOn library={library} minutes={minutes} />
        )}
        {library === undefined || !from ? (
          <EveningPending count={plan === 'double' ? 2 : 3} />
        ) : kind === 'tv' && minutes < SHORTEST_EPISODES ? (
          <Message>{m.evening_too_short_show()}</Message>
        ) : kind === 'film' && minutes < SHORTEST ? (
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
            key={[kind, mood, anywhere, saved, minutes].join()}
            kind={kind}
            minutes={minutes}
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

/** Shows the user has begun, with as many episodes as fit. */
function GoOn({ library, minutes }: { library: Library; minutes: number }) {
  const shows = showsToContinue(library).flatMap((show) => {
    const { runtime } = show.title
    const count = runtime ? episodesThatFit(minutes, runtime) : 0
    return count > 0 ? { ...show, count } : []
  })
  if (shows.length === 0) return null
  return (
    <section aria-labelledby="go-on" className="grid grid-cols-1 gap-5">
      <h2 id="go-on" className={`gutter ${sectionHeading}`}>
        {m.library_continue()}
      </h2>
      <Scroller label={m.library_continue()}>
        {shows.map((show) => (
          <ContinueCard
            key={show.title.key}
            show={show}
            note={m.evening_fit({ count: show.count })}
          />
        ))}
      </Scroller>
    </section>
  )
}

/** What fits of the watchlist; the votes are not known, so they count as many. */
const fromWatchlist = (
  library: Library,
  kind: Kind,
  minutes: number,
  mood: MoodName | undefined,
  services: number[],
) =>
  [...library.entries.values()].flatMap(
    ({ key, watchlistedAt }): Candidate | Candidate[] => {
      const film = library.titles.get(key)
      return watchlistedAt &&
        film?.kind === kind &&
        film.runtime &&
        film.runtime <= minutes &&
        fitsMood(film.genres ?? [], mood, kind) &&
        (services.length === 0 ||
          film.streams?.some(({ id }) => services.includes(id)))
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

function Time(props: ComponentProps<typeof TimeSelect>) {
  return (
    <span className="flex items-center gap-2 sm:gap-3">
      <span aria-hidden="true">{props.label}</span>
      <TimeSelect {...props} />
    </span>
  )
}
