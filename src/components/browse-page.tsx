import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import type { z } from 'zod'

import {
  allowsDecade,
  allowsServices,
  decades,
  type Filters,
  type filmFilters,
  genreList,
  headingFor,
  type Kind,
  languageList,
  lengths,
  lists,
  MAX_PAGES,
  ratings,
  type tvFilters,
} from '@/lib/browse'
import { m } from '@/paraglide/messages.js'
import type { ListedTitle, Service } from '@/server/tmdb/shared'
import { Select } from './select'
import { SiteFooter } from './site-footer'
import { SiteHeader } from './site-header'
import { cardGrid, cardSizes, TitleCard } from './title-link'

/** The lists come from `lists[kind]`, and each route ignores a list it does not have. */
const searchOf = (filters: Filters) =>
  filters as z.infer<typeof filmFilters> & z.infer<typeof tvFilters>

interface Choice {
  key: 'genre' | 'decade' | 'length' | 'rating' | 'language' | 'services'
  /** Name of the filter, and its first entry. */
  label: string
  any: string
  options: { value: string | number | number[]; label: string }[]
}

interface Services {
  available: Service[]
  /** The ones chosen on the settings page. */
  mine: number[]
}

/** The visitor's own services together, then each one alone. */
function serviceOptions(
  { available, mine }: Services,
  chosen: number[] | undefined,
) {
  const options = available.map(({ id, name }) => ({
    value: [id],
    label: name,
  }))
  if (mine.length > 0)
    options.unshift({ value: mine, label: m.filter_my_services() })
  // A shared link can hold other people's services.
  if (chosen && !options.some(({ value }) => `${value}` === `${chosen}`)) {
    options.unshift({
      value: chosen,
      label: m.filter_services_count({ count: chosen.length }),
    })
  }
  // With a single service of their own, the first of the two entries stays.
  return options.filter(
    ({ value }, i) =>
      i === options.findIndex((other) => `${other.value}` === `${value}`),
  )
}

function choicesFor(
  kind: Kind,
  filters: Filters,
  services: Services,
): Choice[] {
  return [
    ...(allowsServices(filters)
      ? [
          {
            key: 'services' as const,
            label: m.filter_service(),
            any: m.filter_service_any(),
            options: serviceOptions(services, filters.services),
          },
        ]
      : []),
    {
      key: 'genre',
      label: m.filter_genre(),
      any: m.filter_genre_any(),
      options: genreList(kind).map(({ id, name }) => ({
        value: id,
        label: name,
      })),
    },
    ...(allowsDecade(filters)
      ? [
          {
            key: 'decade' as const,
            label: m.filter_decade(),
            any: m.filter_decade_any(),
            options: decades.map((value) => ({
              value,
              label: m.filter_decade_value({ decade: value, end: value + 9 }),
            })),
          },
        ]
      : []),
    ...(kind === 'film'
      ? [
          {
            key: 'length' as const,
            label: m.filter_length(),
            any: m.filter_length_any(),
            options: Object.entries(lengths).map(([value, label]) => ({
              value,
              label: label(),
            })),
          },
        ]
      : []),
    {
      key: 'rating',
      label: m.filter_rating(),
      any: m.filter_rating_any(),
      options: ratings.map((value) => ({
        value,
        label: m.filter_rating_value({ rating: value }),
      })),
    },
    {
      key: 'language',
      label: m.filter_language(),
      any: m.filter_language_any(),
      options: languageList().map(({ code, name }) => ({
        value: code,
        label: name,
      })),
    },
  ]
}

export function BrowsePage({
  kind,
  filters,
  result: { titles, total, hasMore, ...services },
}: {
  kind: Kind
  filters: Filters
  result: { titles: ListedTitle[]; total: number; hasMore: boolean } & Services
}) {
  const navigate = useNavigate()
  const loading = useRouterState({ select: (state) => state.isLoading })
  const grid = useRef<HTMLUListElement>(null)
  /** Where the keyboard continues after "Load more". */
  const firstNew = useRef<number>(null)
  const to = kind === 'film' ? '/films' : '/tv'
  const { pages = 1, ...withoutPages } = filters
  const choices = choicesFor(kind, filters, services)
  const active = choices.flatMap(({ key, options }) => {
    const option = options.find(({ value }) => `${value}` === `${filters[key]}`)
    return option ? [{ key, label: option.label }] : []
  })

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when titles were added
  useEffect(() => {
    if (firstNew.current === null) return
    grid.current?.children[firstNew.current]?.querySelector('a')?.focus()
    firstNew.current = null
  }, [titles.length])

  // A changed filter starts from the first page again.
  const change = (changed: Filters) =>
    navigate({
      to,
      search: searchOf({ ...withoutPages, ...changed }),
      resetScroll: false,
    })

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex-1 pb-12 outline-none">
        <h1 className="gutter pt-4 pb-6 text-[clamp(2.75rem,8vw,7.5rem)] leading-[0.9] tracking-[-0.055em]">
          {headingFor(kind, filters)}
        </h1>
        <nav
          aria-label={m.browse_lists()}
          className="flex [scrollbar-width:none] gap-x-6 overflow-x-auto gutter py-1"
        >
          {Object.entries(lists[kind]).map(([list, label]) => {
            const value =
              list === 'popular' ? undefined : (list as Filters['list'])
            return (
              <Link
                key={list}
                to={to}
                search={searchOf({ ...withoutPages, list: value })}
                resetScroll={false}
                activeOptions={{ includeSearch: true, explicitUndefined: true }}
                className="flex min-h-11 shrink-0 items-center text-lg font-bold decoration-3 underline-offset-8 hover:underline aria-[current=page]:underline sm:text-xl"
              >
                {label()}
              </Link>
            )
          })}
        </nav>
        <div className="mt-4 mb-6 flex flex-wrap items-center justify-between gap-y-2">
          <section
            aria-label={m.browse_filters()}
            className="flex [scrollbar-width:none] gap-2 overflow-x-auto gutter py-1 sm:flex-wrap"
          >
            {choices.map(({ key, label, any, options }) => (
              <Select
                key={key}
                label={label}
                chosen={filters[key] !== undefined}
                value={`${filters[key] ?? ''}`}
                onChange={(value) =>
                  change({
                    [key]: options.find((option) => `${option.value}` === value)
                      ?.value,
                  })
                }
              >
                <option value="">{any}</option>
                {options.map(({ value, label }) => (
                  <option key={`${value}`} value={`${value}`}>
                    {label}
                  </option>
                ))}
              </Select>
            ))}
            {services.mine.length === 0 && allowsServices(filters) && (
              <Link
                to="/settings"
                className="flex min-h-12 shrink-0 items-center px-3 font-bold underline decoration-2 underline-offset-4"
              >
                {m.filter_choose_services()}
              </Link>
            )}
          </section>
          <p role="status" className="gutter">
            {loading ? m.loading() : countOf(total, kind)}
            {filters.services &&
              allowsServices(filters) &&
              `. ${m.justwatch()}`}
          </p>
        </div>
        {titles.length > 0 ? (
          <>
            <h2 className="sr-only">{m.browse_results()}</h2>
            <ul
              ref={grid}
              className={`gutter duration-200 motion-safe:transition-opacity ${cardGrid} ${loading ? 'opacity-50' : ''}`}
            >
              {titles.map((title) => (
                <li key={title.id}>
                  <TitleCard title={title} sizes={cardSizes} />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="grid justify-items-start gap-5 gutter py-10">
            <h2 className="text-[clamp(1.75rem,3.4vw,3rem)]">
              {m.browse_empty()}
            </h2>
            <div className="flex flex-wrap gap-2">
              {active.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => change({ [key]: undefined })}
                  className="min-h-14 rounded-button bg-ground-ink px-6 font-bold text-ground"
                >
                  {m.browse_drop({ filter: label })}
                </button>
              ))}
            </div>
          </div>
        )}
        {hasMore ? (
          <div className="mt-8 grid justify-items-center gutter">
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                firstNew.current = titles.length
                navigate({
                  to,
                  search: searchOf({
                    ...filters,
                    pages: pages + 1,
                  }),
                  replace: true,
                  resetScroll: false,
                  viewTransition: false,
                })
              }}
              className="min-h-14 rounded-button bg-ground-ink px-8 font-bold text-ground disabled:opacity-60"
            >
              {loading ? m.loading() : m.browse_more()}
            </button>
          </div>
        ) : (
          pages === MAX_PAGES && (
            <p className="mt-8 gutter text-center">{m.browse_end()}</p>
          )
        )}
      </main>
      <SiteFooter />
    </div>
  )
}

/** TMDB stops counting just past 20,000. */
const countOf = (count: number, kind: Kind) => {
  if (count > 20_000) {
    return kind === 'film' ? m.count_films_over() : m.count_shows_over()
  }
  return kind === 'film' ? m.count_films({ count }) : m.count_shows({ count })
}
