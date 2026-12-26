import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeftRight, X } from 'lucide-react'
import type { ReactNode } from 'react'

import { FilmColours } from '@/components/film-colours'
import { Finder } from '@/components/finder'
import { SeenMark } from '@/components/known'
import { Portrait } from '@/components/portrait'
import { Poster } from '@/components/poster'
import { useShowAll } from '@/components/show-all'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { TitleLink, travel } from '@/components/title-link'
import { sectionHeading } from '@/components/title-sections'
import { genres } from '@/lib/browse'
import {
  type Compared,
  compareSearch,
  isPerson,
  parseSide,
  sideName,
} from '@/lib/compare'
import {
  formatDate,
  formatMoney,
  formatRating,
  formatRuntime,
  regionName,
} from '@/lib/format'
import { pageHead } from '@/lib/head'
import { useLibrary } from '@/library/library'
import { m } from '@/paraglide/messages.js'
import type { Comparison, Side } from '@/server/compare'
import { getComparison } from '@/server/titles.functions'

const SHARED_SHOWN = 24
const FOUND_SHOWN = 6
const NAMES_SHOWN = 3

export const Route = createFileRoute('/compare')({
  validateSearch: compareSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ deps: { a, b } }) => {
    // Someone may have taken the first one away.
    const [first, second] = [a, b].flatMap((side) =>
      side ? parseSide(side) : [],
    )
    return first ? getComparison({ data: { a: first, b: second } }) : null
  },
  head: ({ loaderData }) =>
    pageHead(
      loaderData?.sides.length === 2
        ? loaderData.sides.map(({ name }) => name).join(' + ')
        : m.compare_title(),
      loaderData ? {} : { path: '/compare', text: m.compare_tile() },
    ),
  component: ComparePage,
})

function ComparePage() {
  const comparison = Route.useLoaderData()
  const { sides, people, titles } = comparison ?? {
    ...{ sides: [], people: null, titles: null },
  }
  const navigate = useNavigate({ from: Route.fullPath })
  const [a, b] = sides
  const show = (first?: Compared, second?: Compared) =>
    navigate({
      search: {
        a: first && sideName(first),
        b: second && sideName(second),
      },
      resetScroll: false,
    })
  const rows = rowsOf(sides)
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main
        id="main"
        tabIndex={-1}
        className="grid flex-1 grid-cols-1 content-start gap-8 pb-16 outline-none"
      >
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 gutter pt-4">
          <div>
            <h1 className="text-[clamp(2.75rem,8vw,7.5rem)] leading-[0.9] tracking-[-0.055em]">
              {m.compare_title()}
            </h1>
            {!b && (
              <p className="mt-5 max-w-[44ch] text-lg text-pretty">
                {m.compare_tile()}
              </p>
            )}
          </div>
        </div>
        <div
          className={`mx-auto grid w-full max-w-[112rem] gap-x-1.5 px-1.5 sm:px-2.5 ${a ? 'grid-cols-2' : 'sm:grid-cols-2'}`}
          style={{ gridTemplateRows: `repeat(${rows.length + 1}, auto)` }}
        >
          {[a, b].map((side, i) =>
            side ? (
              <Half
                key={sideName(side)}
                side={side}
                facts={rows.map(({ label, values }) => [label, values[i]])}
                // What stays is the other one.
                onChange={() => show(i === 0 ? b : a)}
              />
            ) : (
              <Picker
                // Empty again for another first one.
                key={i === 0 ? 'first' : a && sideName(a)}
                beside={i === 0 ? undefined : a}
                locked={i === 1 && !a}
                onChoose={(chosen) =>
                  i === 0 ? show(chosen) : show(a, chosen)
                }
              />
            ),
          )}
        </div>
        {people && <SharedPeople people={people} sides={sides} />}
        {titles && <SharedTitles titles={titles} sides={sides} />}
      </main>
      <SiteFooter />
    </div>
  )
}

/** One of the two, flooding its half of the page with its colours. */
function Half({
  side,
  facts,
  onChange,
}: {
  side: Side
  facts: [string, ReactNode][]
  onChange: () => void
}) {
  const { kind, id, name, image, poster } = side
  const size = '(min-width: 1024px) 20rem, 44vw'
  const heading =
    'text-[clamp(1.5rem,5vw,5rem)] leading-[0.95] tracking-[-0.045em] [overflow-wrap:anywhere] hyphens-auto decoration-4 underline-offset-8 hover:underline'
  return (
    <FilmColours
      poster={poster}
      className="row-span-full grid min-w-0 grid-rows-subgrid content-start rounded-panel p-2.5 pb-6 sm:p-4 sm:pb-8"
    >
      <article className="contents">
        <div className="grid content-start gap-x-8 gap-y-4 pb-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:items-end">
          {kind === 'person' ? (
            <Portrait
              name={name}
              photo={image}
              sizes={size}
              className="aspect-2/3 w-full rounded-art"
            />
          ) : (
            <Poster
              poster={image}
              sizes={size}
              eager
              className="aspect-2/3 w-full rounded-art"
            />
          )}
          <div className="grid min-w-0 content-end justify-items-start gap-3 px-1.5">
            <h2 className="w-full text-[length:inherit]">
              {kind === 'person' ? (
                <Link
                  to="/person/$id"
                  params={{ id }}
                  onClick={travel(`person-${id}`)}
                  className={heading}
                >
                  {name}
                </Link>
              ) : (
                <TitleLink title={{ kind, id }} className={heading}>
                  {name}
                </TitleLink>
              )}
            </h2>
            <button
              type="button"
              aria-label={m.compare_change({ name })}
              title={m.compare_change({ name })}
              onClick={onChange}
              className="grid size-12 place-items-center rounded-full inset-ring-2 inset-ring-current/45 hover:inset-ring-current"
            >
              <X />
            </button>
          </div>
        </div>
        {facts.map(([label, value]) => (
          <dl
            key={label}
            className="border-t border-current/25 px-1.5 py-3 leading-tight"
          >
            <dt className="text-sm sm:text-base">{label}</dt>
            <dd className="text-[clamp(1.0625rem,2.2vw,2rem)] leading-tight font-bold tracking-[-0.025em] [overflow-wrap:anywhere]">
              {value || <span aria-hidden="true">–</span>}
            </dd>
          </dl>
        ))}
      </article>
    </FilmColours>
  )
}

/** The facts at least one side has, those of both in the same row. */
function rowsOf(sides: Side[]) {
  const row = (label: string, value: (side: Side) => ReactNode) => ({
    ...{ label, values: sides.map(value) },
  })
  const names = (all: string[]) => all.slice(0, NAMES_SHOWN).join(', ')
  return [
    row(m.fact_year(), (side) =>
      side.kind === 'person'
        ? null
        : side.endYear && side.year && side.endYear !== side.year
          ? m.fact_years_value({ from: side.year, to: side.endYear })
          : side.year,
    ),
    row(m.fact_length(), (side) =>
      side.kind === 'person' || !side.runtime
        ? null
        : side.kind === 'tv'
          ? m.evening_each({ length: formatRuntime(side.runtime) })
          : formatRuntime(side.runtime),
    ),
    row(m.fact_episodes(), (side) => side.kind !== 'person' && side.episodes),
    row(m.compare_rating(), (side) =>
      side.kind !== 'person' && side.rating
        ? m.fact_rating({ rating: formatRating(side.rating) })
        : null,
    ),
    row(m.compare_maker(), (side) =>
      side.kind === 'person' ? null : names(side.makers),
    ),
    row(m.fact_genres(), (side) => {
      const { kind } = side
      return kind === 'person'
        ? null
        : names(side.genres.flatMap((id) => genres[kind][id]?.() ?? []))
    }),
    row(m.detail_countries({ count: 2 }), (side) =>
      side.kind === 'person' ? null : names(side.countries.map(regionName)),
    ),
    row(m.fact_certification(), (side) =>
      side.kind === 'person' ? null : side.certification,
    ),
    row(m.compare_stream(), (side) =>
      side.kind === 'person' ? null : names(side.streams),
    ),
    row(m.detail_budget(), (side) =>
      side.kind !== 'person' && side.budget ? formatMoney(side.budget) : null,
    ),
    row(m.detail_revenue(), (side) =>
      side.kind !== 'person' && side.revenue ? formatMoney(side.revenue) : null,
    ),
    row(m.person_known_for(), (side) =>
      side.kind === 'person' ? side.department : null,
    ),
    row(m.person_born(), (side) =>
      side.kind === 'person' && side.born ? formatDate(side.born) : null,
    ),
    row(m.person_died(), (side) =>
      side.kind === 'person' && side.died ? formatDate(side.died) : null,
    ),
    row(m.person_birthplace(), (side) =>
      side.kind === 'person' ? side.birthplace : null,
    ),
    row(m.compare_first_credit(), (side) =>
      side.kind === 'person' ? side.firstYear : null,
    ),
    row(m.nav_films(), (side) => (side.kind === 'person' ? side.films : null)),
    row(m.nav_tv(), (side) => (side.kind === 'person' ? side.shows : null)),
  ].filter(({ values }) => values.some(Boolean))
}

/** The empty half: a search for what comes next to `beside`. */
function Picker({
  beside,
  locked,
  onChoose,
}: {
  beside: Side | undefined
  /** The first one has to be chosen before. */
  locked: boolean
  onChoose: (chosen: Compared) => void
}) {
  const person = beside && isPerson(beside)
  const label = !beside
    ? m.compare_any()
    : person
      ? m.compare_a_person()
      : m.compare_a_title()
  return (
    <div
      className={`row-span-full grid min-h-[24rem] min-w-0 content-start gap-3 rounded-panel bg-chip p-2.5 sm:p-5 ${locked ? 'max-sm:hidden' : ''}`}
    >
      {!locked && (
        <p className="px-1.5 pt-1.5 text-xl leading-tight font-bold tracking-tight">
          {label}
        </p>
      )}
      {!locked && (
        <Finder
          label={label}
          placeholder={m.nav_search()}
          type={person ? 'person' : undefined}
          idle={
            !person && (
              <Mine without={beside && sideName(beside)} onChoose={onChoose} />
            )
          }
        >
          {({ titles, people }) => {
            const found = [
              ...(person
                ? []
                : titles.map((title) => ({
                    ...{ kind: title.kind, id: title.id, name: title.title },
                    ...{ image: title.poster, detail: title.year },
                  }))),
              ...(beside && !person
                ? []
                : people.map(({ id, name, photo, role }) => ({
                    ...{ kind: 'person' as const, id, name },
                    ...{ image: photo, detail: role },
                  }))),
            ].filter((one) => !beside || sideName(one) !== sideName(beside))
            // Neither should push the other out of a short list.
            const shown = [
              ...found.filter(({ kind }) => kind !== 'person'),
              ...found.filter(({ kind }) => kind === 'person'),
            ]
            const few =
              beside || shown.length <= FOUND_SHOWN
                ? shown.slice(0, FOUND_SHOWN)
                : [
                    ...shown
                      .filter(({ kind }) => kind !== 'person')
                      .slice(0, FOUND_SHOWN - 2),
                    ...shown.filter(isPerson).slice(0, 2),
                  ]
            if (few.length === 0) {
              return <p role="status">{m.compare_nothing()}</p>
            }
            return <Choices found={few} onChoose={onChoose} />
          }}
        </Finder>
      )}
      {locked && (
        <ArrowLeftRight
          strokeWidth={1.5}
          className="mx-auto mt-32 size-16 opacity-40"
        />
      )}
    </div>
  )
}

interface Choice extends Compared {
  name: string
  image: string | null
  detail: string | number | null
}

function Choices({
  found,
  onChoose,
}: {
  found: Choice[]
  onChoose: (chosen: Compared) => void
}) {
  return (
    <ul className="grid gap-1.5">
      {found.map((one) => {
        const shape = 'aspect-2/3 w-12 shrink-0 rounded-xl'
        return (
          <li key={sideName(one)}>
            <button
              type="button"
              onClick={() => onChoose(one)}
              className="flex w-full items-center gap-3 rounded-2xl p-1.5 text-left hover:bg-ground"
            >
              {one.kind === 'person' ? (
                <Portrait
                  name={one.name}
                  photo={one.image}
                  sizes="3.5rem"
                  className={shape}
                />
              ) : (
                <Poster poster={one.image} sizes="3.5rem" className={shape} />
              )}
              <span className="min-w-0 leading-tight [overflow-wrap:anywhere]">
                <strong className="block">{one.name}</strong>
                {one.detail}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** What the user has seen last, as a start. */
function Mine({
  without,
  onChoose,
}: {
  without: string | undefined
  onChoose: (chosen: Compared) => void
}) {
  const library = useLibrary()
  const latest = [...(library?.viewings ?? [])]
    .filter(([key]) => key !== without)
    .map(([key, all]) => ({
      key,
      date:
        all
          .map(({ date }) => date ?? '')
          .sort()
          .at(-1) ?? '',
    }))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, FOUND_SHOWN)
    .flatMap(({ key }) => library?.titles.get(key) ?? [])
  return (
    <Choices
      found={latest.map(({ kind, id, title, poster, year }) => ({
        ...{ kind, id, name: title, image: poster, detail: year },
      }))}
      onChoose={onChoose}
    />
  )
}

/** What someone did in each of the two. */
function Roles({ roles, names }: { roles: string[]; names: string[] }) {
  if (roles[0] === roles[1]) {
    return <span className="mt-1 block leading-snug">{roles[0]}</span>
  }
  return names.map((name, i) => (
    <span key={name} className="mt-1 block leading-snug">
      <span className="font-bold">{name}</span>
      {roles[i] && `: ${roles[i]}`}
    </span>
  ))
}

function SharedPeople({
  people,
  sides,
}: {
  people: NonNullable<Comparison['people']>
  sides: Side[]
}) {
  const { shown, button } = useShowAll(people, SHARED_SHOWN)
  return (
    <section aria-labelledby="shared" className="grid gap-6 gutter pt-6">
      <h2 id="shared" className={sectionHeading}>
        {people.length > 0
          ? m.compare_people({ count: people.length })
          : m.compare_people_none()}
      </h2>
      <ul className="grid gap-x-8 gap-y-5 md:grid-cols-2 xl:grid-cols-3">
        {shown.map((person) => (
          <li key={person.id}>
            <Link
              to="/person/$id"
              params={{ id: person.id }}
              onClick={travel(`person-${person.id}`)}
              className="group flex gap-4 rounded-2xl"
            >
              <Portrait
                name={person.name}
                photo={person.photo}
                sizes="6rem"
                className="h-28 w-21 shrink-0 rounded-2xl"
              />
              <span className="min-w-0 self-center [overflow-wrap:anywhere]">
                <strong className="block text-xl leading-tight tracking-tight decoration-2 underline-offset-4 group-hover:underline">
                  {person.name}
                </strong>
                <Roles
                  roles={person.roles}
                  names={sides.map(({ name }) => name)}
                />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {button}
    </section>
  )
}

function SharedTitles({
  titles,
  sides,
}: {
  titles: NonNullable<Comparison['titles']>
  sides: Side[]
}) {
  const { shown, button } = useShowAll(titles, SHARED_SHOWN)
  return (
    <section aria-labelledby="shared" className="grid gap-6 gutter pt-6">
      <h2 id="shared" className={sectionHeading}>
        {titles.length > 0
          ? m.compare_titles({ count: titles.length })
          : m.compare_titles_none()}
      </h2>
      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {shown.map(({ title, roles }) => (
          <li key={`${title.kind}${title.id}`} className="reveal">
            <TitleLink title={title} className="group block h-full rounded-3xl">
              <FilmColours
                poster={title.poster}
                className="flex h-full items-center gap-4 rounded-3xl p-2 pr-5 duration-200 ease-settle group-hover:-translate-y-1 motion-safe:transition-transform"
              >
                <Poster
                  poster={title.poster}
                  sizes="6rem"
                  className="aspect-2/3 w-24 shrink-0 rounded-2xl"
                />
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  <strong className="block text-xl leading-[1.05] tracking-tight">
                    {title.title}
                    <SeenMark title={title} />
                  </strong>
                  {title.year}
                  <Roles roles={roles} names={sides.map(({ name }) => name)} />
                </span>
              </FilmColours>
            </TitleLink>
          </li>
        ))}
      </ul>
      {button}
    </section>
  )
}
