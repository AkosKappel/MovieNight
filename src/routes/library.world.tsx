import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { Globe } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { FilmColours } from '@/components/film-colours'
import { Empty, LibraryPage, mainButton } from '@/components/library-page'
import { Modal } from '@/components/modal'
import { Poster } from '@/components/poster'
import { useShowAll } from '@/components/show-all'
import { TitleCard } from '@/components/title-link'
import { sectionHeading, textLink } from '@/components/title-sections'
import { countryList } from '@/lib/browse'
import { byName, regionName } from '@/lib/format'
import { pageHead } from '@/lib/head'
import { imageUrl } from '@/lib/image'
import { usePalette } from '@/lib/use-palette'
import world from '@/lib/world.json'
import type { Library, StoredTitle } from '@/library/types'
import { filmsByCountry } from '@/library/world'
import { m } from '@/paraglide/messages.js'

const POSTERS_SHOWN = 4
const SEEN_SHOWN = 18
const shapes = Object.entries(world.countries)
/** Where Europe lies on the map, as a part of its width. */
const EUROPE = 0.54

interface Country {
  code: string
  films: StoredTitle[]
}

export const Route = createFileRoute('/library/world')({
  head: () => pageHead(m.world_title()),
  component: WorldPage,
})

function WorldPage() {
  return (
    <LibraryPage heading={m.world_title()}>
      {(library) => <World library={library} />}
    </LibraryPage>
  )
}

function World({ library }: { library: Library }) {
  const { countries, pending } = filmsByCountry(library)
  const [open, setOpen] = useState<Country>()
  const dialog = useRef<HTMLDialogElement>(null)
  const show = (country: Country) => {
    setOpen(country)
    dialog.current?.showModal()
  }
  const { shown, button } = useShowAll(countries, SEEN_SHOWN)
  if (countries.length === 0 && pending === 0) {
    return (
      <Empty
        Icon={Globe}
        action={
          <Link to="/films" className={mainButton}>
            {m.nav_films()}
          </Link>
        }
      >
        {m.world_empty()}
      </Empty>
    )
  }
  const seen = new Set(countries.map(({ code }) => code))
  const left = shapes.filter(([code]) => !seen.has(code)).length
  return (
    <div className="grid grid-cols-1 gap-14">
      <div className="grid grid-cols-1 gap-6">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 gutter">
          <p className="flex items-end gap-4 text-xl leading-tight font-bold tracking-tight">
            <span className="text-[clamp(4rem,10vw,9rem)] leading-[0.78] tracking-[-0.06em]">
              {countries.length}
            </span>
            <span>
              {m.world_countries({ count: countries.length })}
              <span className="block font-medium">
                {m.world_left({ count: left })}
              </span>
            </span>
          </p>
          <p className="max-w-[34ch] text-pretty">
            {pending > 0
              ? m.world_pending({ count: pending })
              : m.world_colours()}
          </p>
        </div>
        <WorldMap countries={countries} onOpen={show} />
      </div>
      {countries.length > 0 && (
        <section aria-labelledby="seen" className="grid gap-6 gutter">
          <h2 id="seen" className={sectionHeading}>
            {m.world_seen()}
          </h2>
          <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((country) => (
              <li key={country.code} className="reveal">
                <CountryCard country={country} onOpen={() => show(country)} />
              </li>
            ))}
          </ul>
          {button}
        </section>
      )}
      <Missing seen={seen} />
      <Modal
        ref={dialog}
        title={open ? regionName(open.code) : m.world_title()}
        className="sm:w-[min(56rem,calc(100vw-2rem))]"
      >
        {open && (
          <>
            <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
              {open.films.map((film) => (
                <li key={film.key}>
                  <TitleCard
                    title={film}
                    sizes="(min-width: 640px) 13rem, 45vw"
                  />
                </li>
              ))}
            </ul>
            <Link
              to="/films"
              search={{ country: open.code }}
              className={`justify-self-start ${textLink}`}
            >
              {m.world_more({ country: regionName(open.code) })}
            </Link>
          </>
        )}
      </Modal>
    </div>
  )
}

/** For the pointer only: the lists below say and do the same. */
function WorldMap({
  countries,
  onOpen,
}: {
  countries: Country[]
  onOpen: (country: Country) => void
}) {
  const navigate = useNavigate()
  const frame = useRef<HTMLDivElement>(null)
  const [over, setOver] = useState<string>()
  const byCode = new Map(countries.map((one) => [one.code, one]))
  useEffect(() => {
    // On a phone the map is wider than the screen.
    const { current } = frame
    if (!current) return
    current.scrollLeft = current.scrollWidth * EUROPE - current.clientWidth / 2
  }, [])
  const codeAt = (target: EventTarget) => (target as SVGElement).dataset.country
  const name = over && regionName(over)
  return (
    <div className="relative">
      <div
        ref={frame}
        className="[scrollbar-width:none] overflow-x-auto gutter"
      >
        <svg
          viewBox={`0 0 ${world.width} ${world.height}`}
          aria-hidden="true"
          className="world w-full min-w-[56rem]"
          onPointerOver={({ target }) => setOver(codeAt(target))}
          onPointerLeave={() => setOver(undefined)}
          onClick={({ target }) => {
            const code = codeAt(target)
            const country = code && byCode.get(code)
            if (country) onOpen(country)
            else if (code) navigate({ to: '/films', search: { country: code } })
          }}
        >
          {shapes.map(([code, shape]) => (
            <Shape
              key={code}
              code={code}
              shape={shape}
              film={byCode.get(code)?.films[0]}
            />
          ))}
        </svg>
      </div>
      {name && (
        <p
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-(--gutter) rounded-button bg-ground-ink px-5 py-3 text-xl font-bold tracking-tight text-ground max-sm:hidden"
        >
          {m.world_open({
            country: name,
            count: byCode.get(over)?.films.length ?? 0,
          })}
        </p>
      )}
    </div>
  )
}

function Shape({
  code,
  shape,
  film,
}: {
  code: string
  shape: string
  film: StoredTitle | undefined
}) {
  const palette = usePalette(
    film?.poster ? imageUrl(film.poster, 'w92') : undefined,
  )
  return (
    <path
      d={shape}
      data-country={code}
      className={film ? 'fill-ground-ink' : 'fill-ground-ink/13'}
      style={palette && { fill: palette.film }}
    />
  )
}

function CountryCard({
  country: { code, films },
  onOpen,
}: {
  country: Country
  onOpen: () => void
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={m.world_open({
        country: regionName(code),
        count: films.length,
      })}
      className="group block h-full w-full rounded-3xl text-left"
    >
      <FilmColours
        poster={films[0].poster}
        className="flex h-full items-center gap-4 overflow-hidden rounded-3xl p-3 pl-5 duration-200 ease-settle group-hover:-translate-y-1 motion-safe:transition-transform"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[clamp(2.5rem,4vw,3.75rem)] leading-[0.9] font-bold tracking-[-0.055em]">
            {films.length}
          </span>
          <span className="mt-1.5 block text-xl leading-tight font-bold tracking-tight [overflow-wrap:anywhere]">
            {regionName(code)}
          </span>
        </span>
        <span className="flex shrink-0 *:not-first:-ml-9">
          {films.slice(0, POSTERS_SHOWN).map((film) => (
            <Poster
              key={film.key}
              poster={film.poster}
              sizes="5rem"
              className="aspect-2/3 w-16 rounded-xl shadow-lg"
            />
          ))}
        </span>
      </FilmColours>
    </button>
  )
}

/** The countries with the most films to discover first, then all others by name. */
function Missing({ seen }: { seen: Set<string> }) {
  const known = countryList().filter(({ code }) => !seen.has(code))
  const others = shapes
    .filter(
      ([code]) => !seen.has(code) && !known.some((one) => one.code === code),
    )
    .map(([code]) => ({ code, name: regionName(code) }))
    .sort(byName)
  const { shown, button } = useShowAll(
    [...known, ...others],
    known.length || 24,
  )
  if (shown.length === 0) return null
  return (
    <section aria-labelledby="missing" className="grid gap-6 gutter">
      <div>
        <h2 id="missing" className={sectionHeading}>
          {m.world_missing()}
        </h2>
        <p className="mt-3 text-lg">{m.world_missing_text()}</p>
      </div>
      <ul className="flex flex-wrap gap-2">
        {shown.map(({ code, name }) => (
          <li key={code}>
            <Link
              to="/films"
              search={{ country: code }}
              className="flex min-h-12 items-center rounded-button bg-chip px-5 font-bold duration-150 hover:bg-ground-ink hover:text-ground motion-safe:transition-colors"
            >
              {name}
            </Link>
          </li>
        ))}
      </ul>
      {button}
    </section>
  )
}
