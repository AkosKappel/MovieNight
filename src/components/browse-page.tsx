import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import type { z } from 'zod'

import {
  allowsDecade,
  allowsServices,
  allowsSort,
  countryList,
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
  subjectOf,
  type tvFilters,
} from '@/lib/browse'
import { capitalize } from '@/lib/format'
import { pageHead } from '@/lib/head'
import { imageUrl } from '@/lib/image'
import { m } from '@/paraglide/messages.js'
import type { Subject } from '@/server/tmdb/lists'
import type { ListedTitle, Service } from '@/server/tmdb/shared'
import { LoadMore, useLoadMore } from './load-more'
import { Select } from './select'
import { SiteFooter } from './site-footer'
import { SiteHeader } from './site-header'
import { cardGrid, cardSizes, TitleCard } from './title-link'

/** The lists come from `lists[kind]`, and each route ignores a list it does not have. */
const searchOf = (filters: Filters) =>
  filters as z.infer<typeof filmFilters> & z.infer<typeof tvFilters>

interface Choice {
  key:
    | 'genre'
    | 'decade'
    | 'length'
    | 'rating'
    | 'language'
    | 'country'
    | 'services'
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
    {
      key: 'country',
      label: m.filter_country(),
      any: m.filter_country_any(),
      options: countryList().map(({ code, name }) => ({
        value: code,
        label: name,
      })),
    },
  ]
}

const sorts = {
  popular: m.sort_popular,
  newest: m.sort_newest,
  oldest: m.sort_oldest,
  revenue: m.sort_revenue,
}
const subjectNames = {
  studio: m.subject_studio,
  network: m.subject_network,
  keyword: m.subject_keyword,
}

/** Lists, genres and subjects are pages worth finding; other filters are not. */
export function browseHead(
  kind: Kind,
  filters: Filters,
  subject: Subject | null | undefined,
) {
  const about = subjectOf(filters)
  const plain = Object.entries(filters).every(
    ([key, value]) =>
      value === undefined || ['list', 'genre', about?.type].includes(key),
  )
  const query = new URLSearchParams()
  if (filters.list) query.set('list', filters.list)
  if (filters.genre) query.set('genre', String(filters.genre))
  if (about) query.set(about.type, String(about.id))
  const path = kind === 'film' ? '/films' : '/tv'
  const heading = headingFor(kind, filters)
  return pageHead(subject ? `${subject.name}: ${heading}` : heading, {
    path: plain ? `${path}${query.size ? `?${query}` : ''}` : undefined,
  })
}

export function BrowsePage({
  kind,
  filters,
  result: { titles, total, hasMore, subject, ...services },
}: {
  kind: Kind
  filters: Filters
  result: {
    titles: ListedTitle[]
    total: number
    hasMore: boolean
    subject: Subject | null
  } & Services
}) {
  const navigate = useNavigate()
  const loading = useRouterState({ select: (state) => state.isLoading })
  const { list, remember } = useLoadMore(titles.length)
  const to = kind === 'film' ? '/films' : '/tv'
  const { pages = 1, ...withoutPages } = filters
  const choices = choicesFor(kind, filters, services)
  const active = choices.flatMap(({ key, options }) => {
    const option = options.find(({ value }) => `${value}` === `${filters[key]}`)
    return option ? [{ key, label: option.label }] : []
  })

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
          {subject ? (
            <span lang={subject.type === 'keyword' ? 'en' : undefined}>
              {subject.type === 'keyword'
                ? capitalize(subject.name)
                : subject.name}
            </span>
          ) : (
            headingFor(kind, filters)
          )}
        </h1>
        {subject && (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 gutter pb-4">
            {subject.logo && (
              // On white, because most logos are made for it.
              <img
                src={imageUrl(subject.logo, 'w185')}
                alt=""
                className="h-14 max-w-44 rounded-xl bg-white object-contain p-2 ring-1 ring-black/10"
              />
            )}
            <p className="text-lg">{subjectNames[subject.type]()}</p>
            {subject.type !== 'network' &&
              (['film', 'tv'] as const).map((other) => (
                <Link
                  key={other}
                  to={other === 'film' ? '/films' : '/tv'}
                  search={searchOf({ [subject.type]: subject.id })}
                  className={`flex min-h-11 items-center rounded-button px-5 font-bold ${other === kind ? 'bg-ground-ink text-ground' : 'bg-chip'}`}
                >
                  {other === 'film' ? m.nav_films() : m.nav_tv()}
                </Link>
              ))}
          </div>
        )}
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
          <div className="flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-2 gutter">
            <p role="status">
              {loading ? m.loading() : countOf(total, kind)}
              {filters.services &&
                allowsServices(filters) &&
                `. ${m.justwatch()}`}
            </p>
            {allowsSort(filters) && (
              <Select
                label={m.sort()}
                value={filters.sort ?? 'popular'}
                chosen={filters.sort !== undefined}
                onChange={(value) =>
                  change({
                    sort:
                      value === 'popular'
                        ? undefined
                        : (value as Filters['sort']),
                  })
                }
              >
                {Object.entries(sorts)
                  .filter(([value]) => kind === 'film' || value !== 'revenue')
                  .map(([value, label]) => (
                    <option key={value} value={value}>
                      {label()}
                    </option>
                  ))}
              </Select>
            )}
          </div>
        </div>
        {titles.length > 0 ? (
          <>
            <h2 className="sr-only">{m.browse_results()}</h2>
            <ul
              ref={list}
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
          <LoadMore
            onClick={() => {
              remember()
              navigate({
                to,
                search: searchOf({ ...filters, pages: pages + 1 }),
                replace: true,
                resetScroll: false,
              })
            }}
          />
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
