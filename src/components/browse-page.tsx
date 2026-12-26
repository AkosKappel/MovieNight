import { Link, useNavigate } from '@tanstack/react-router'
import {
  ArrowUpDown,
  CalendarClock,
  CalendarDays,
  Clock,
  Flame,
  Globe,
  Languages,
  type LucideIcon,
  RadioTower,
  SearchX,
  Shapes,
  Star,
  Ticket,
  Trophy,
  Tv,
  X,
} from 'lucide-react'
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
  type tvFilters,
} from '@/lib/browse'
import { capitalize } from '@/lib/format'
import { imageUrl } from '@/lib/image'
import { m } from '@/paraglide/messages.js'
import { getMoreTitles } from '@/server/titles.functions'
import type { Subject } from '@/server/tmdb/lists'
import type { ListedTitle, Service } from '@/server/tmdb/shared'
import { EndlessGrid } from './endless-grid'
import { useRefreshing } from './progress'
import { Select } from './select'
import { SiteFooter } from './site-footer'
import { SiteHeader } from './site-header'
import { pageTitle, tab, tabRow } from './tabs'
import { cardSizes, TitleCard } from './title-link'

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
  Icon: LucideIcon
  options: {
    value: string | number | number[]
    label: string
    logo?: string | null
  }[]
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
  const options: Choice['options'] = available.map(({ id, name, logo }) => ({
    value: [id],
    label: name,
    logo,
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
            Icon: Tv,
            any: m.filter_service_any(),
            options: serviceOptions(services, filters.services),
          },
        ]
      : []),
    {
      key: 'genre',
      label: m.filter_genre(),
      Icon: Shapes,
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
            Icon: CalendarDays,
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
            Icon: Clock,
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
      Icon: Star,
      any: m.filter_rating_any(),
      options: ratings.map((value) => ({
        value,
        label: m.filter_rating_value({ rating: value }),
      })),
    },
    {
      key: 'language',
      label: m.filter_language(),
      Icon: Languages,
      any: m.filter_language_any(),
      options: languageList().map(({ code, name }) => ({
        value: code,
        label: name,
      })),
    },
    {
      key: 'country',
      label: m.filter_country(),
      Icon: Globe,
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
const listIcons = {
  popular: Flame,
  'top-rated': Trophy,
  'in-cinemas': Ticket,
  upcoming: CalendarClock,
  'on-air': RadioTower,
}
const subjectNames = {
  studio: m.subject_studio,
  network: m.subject_network,
  keyword: m.subject_keyword,
}

export function BrowsePage({
  kind,
  filters,
  result: { titles, total, hasMore, subject, available, mine },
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
  const loading = useRefreshing()
  const to = kind === 'film' ? '/films' : '/tv'
  const choices = choicesFor(kind, filters, { available, mine })
  const active = choices.flatMap(({ key, options }) => {
    const option = options.find(({ value }) => `${value}` === `${filters[key]}`)
    return option ? [{ key, label: option.label }] : []
  })

  const change = (changed: Filters) =>
    navigate({
      to,
      search: searchOf({ ...filters, ...changed }),
      resetScroll: false,
    })

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex-1 pb-12 outline-none">
        <h1 className={`gutter pt-4 pb-6 ${pageTitle}`}>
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
        <nav aria-label={m.browse_lists()} className={tabRow}>
          {Object.entries(lists[kind]).map(([list, label]) => {
            const value =
              list === 'popular' ? undefined : (list as Filters['list'])
            const Icon = listIcons[value ?? 'popular']
            return (
              <Link
                key={list}
                to={to}
                search={searchOf({ ...filters, list: value })}
                resetScroll={false}
                activeOptions={{ includeSearch: true, explicitUndefined: true }}
                className={tab}
              >
                <Icon />
                {label()}
              </Link>
            )
          })}
        </nav>
        <div className="mt-4 mb-6 flex flex-wrap items-center justify-between gap-y-2">
          <section
            aria-label={m.browse_filters()}
            className="flex [scroll-padding-inline:var(--gutter)] [scrollbar-width:none] gap-2 overflow-x-auto gutter py-1 sm:flex-wrap"
          >
            {choices.map(({ key, label, any, Icon, options }) => (
              <Select
                key={key}
                label={label}
                Icon={Icon}
                chosen={filters[key] !== undefined}
                value={`${filters[key] ?? ''}`}
                options={[
                  { value: '', label: any },
                  ...options.map((option) => ({
                    ...option,
                    value: `${option.value}`,
                  })),
                ]}
                onChange={(value) =>
                  change({
                    [key]: options.find((option) => `${option.value}` === value)
                      ?.value,
                  })
                }
              />
            ))}
            {active.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  change(
                    Object.fromEntries(
                      active.map(({ key }) => [key, undefined]),
                    ),
                  )
                }
                className="flex min-h-12 shrink-0 items-center gap-2 rounded-button px-3 font-bold hover:bg-chip"
              >
                <X />
                {m.filter_clear()}
              </button>
            )}
            {mine.length === 0 && allowsServices(filters) && (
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
                Icon={ArrowUpDown}
                value={filters.sort ?? 'popular'}
                chosen={filters.sort !== undefined}
                options={Object.entries(sorts)
                  .filter(([value]) => kind === 'film' || value !== 'revenue')
                  .map(([value, label]) => ({ value, label: label() }))}
                onChange={(value) =>
                  change({
                    sort:
                      value === 'popular'
                        ? undefined
                        : (value as Filters['sort']),
                  })
                }
              />
            )}
          </div>
        </div>
        {titles.length > 0 ? (
          <div
            className={`gutter duration-200 motion-safe:transition-opacity ${loading ? 'opacity-50' : ''}`}
          >
            <h2 className="sr-only">{m.browse_results()}</h2>
            <EndlessGrid
              id={`${kind} ${JSON.stringify(filters)}`}
              first={{ items: titles, hasMore }}
              load={async (page) => {
                const { titles, hasMore } = await getMoreTitles({
                  data: { page, list: { kind, filters: searchOf(filters) } },
                })
                return { items: titles, hasMore }
              }}
              keyOf={({ id }) => id}
              // TMDB counts more than it shows.
              total={Math.min(total, MAX_PAGES * 20)}
            >
              {(title) => <TitleCard title={title} sizes={cardSizes} />}
            </EndlessGrid>
          </div>
        ) : (
          <div className="grid justify-items-start gap-5 gutter py-10">
            <SearchX className="size-12" />
            <h2 className="text-[clamp(1.75rem,3.4vw,3rem)]">
              {m.browse_empty()}
            </h2>
            <div className="flex flex-wrap gap-2">
              {active.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => change({ [key]: undefined })}
                  className="flex min-h-14 items-center gap-2.5 rounded-button bg-ground-ink px-6 font-bold text-ground"
                >
                  <X />
                  {m.browse_drop({ filter: label })}
                </button>
              ))}
            </div>
          </div>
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
