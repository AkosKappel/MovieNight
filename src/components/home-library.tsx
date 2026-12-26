import { Link } from '@tanstack/react-router'

import { Play } from 'lucide-react'
import { today, useLibrary } from '@/library/library'
import { readyToStream } from '@/library/streams'
import type { Library } from '@/library/types'
import { useSuggestions } from '@/library/use-suggestions'
import { yearStory } from '@/library/year'
import { m } from '@/paraglide/messages.js'
import { FilmColours } from './film-colours'
import { HomeSection } from './home-section'
import { titlesOf } from './library-page'
import { Scroller } from './scroller'
import { StripCard } from './title-link'
import { textLink } from './title-sections'
import { ContinueCard, showsToContinue } from './your-title'

const SHOWN = 12
/** Fewer titles make no story. */
const YEAR_FROM = 5
/** Fewer do not fill a row. */
const ROW = 4

/** What the library adds to the home page. Nothing for someone who keeps none. */
export function HomeLibrary({ services }: { services: number[] }) {
  const library = useLibrary()
  if (!library) return null
  const running = showsToContinue(library)
  const ready = readyToStream(library, services, today()).slice(0, SHOWN)
  const saved = titlesOf(
    library,
    [...library.entries.values()]
      .filter(({ watchlistedAt }) => watchlistedAt)
      .sort((a, b) =>
        (b.watchlistedAt ?? '').localeCompare(a.watchlistedAt ?? ''),
      )
      .slice(0, SHOWN)
      .map(({ key }) => key),
  )
  return (
    <>
      <YearCard library={library} />
      <HomeSection heading={m.library_continue()} titles={running}>
        <Scroller label={m.library_continue()}>
          {running.map((show) => (
            <ContinueCard key={show.title.key} show={show} />
          ))}
        </Scroller>
      </HomeSection>
      <HomeSection heading={m.ready_title()} titles={ready}>
        <Scroller label={m.ready_title()}>
          {ready.map(({ title, service, isNew }) => (
            <StripCard
              key={title.key}
              title={title}
              note={isNew ? m.ready_new({ service }) : service}
            />
          ))}
        </Scroller>
        <p className="gutter text-sm">{m.justwatch()}</p>
      </HomeSection>
      <Suggestions library={library} />
      <HomeSection
        heading={m.watchlist()}
        titles={saved}
        more={
          <Link to="/library" className={textLink}>
            {m.home_watchlist_all()}
          </Link>
        }
      >
        <Scroller label={m.watchlist()}>
          {saved.map((title) => (
            <StripCard key={title.key} title={title} />
          ))}
        </Scroller>
      </HomeSection>
    </>
  )
}

/** Around New Year, the way to the year in review. */
function YearCard({ library }: { library: Library }) {
  const [year, month] = today().split('-').map(Number)
  if (month !== 12 && month !== 1) return null
  const told = month === 1 ? year - 1 : year
  const story = yearStory(library, told)
  if (!story || story.titles.length < YEAR_FROM) return null
  const [first] = story.best
  return (
    <div className="gutter">
      <FilmColours
        poster={(first?.title ?? story.titles[0]).poster}
        className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6 rounded-panel p-[clamp(1.5rem,4vw,3.5rem)]"
      >
        <div>
          <h2 className="text-[clamp(2.5rem,6vw,5.5rem)] leading-[0.9] tracking-[-0.05em]">
            {m.year_title({ year: String(told) })}
          </h2>
          <p className="mt-4 max-w-[44ch] text-lg text-pretty">
            {m.year_card()}
          </p>
        </div>
        <Link
          to="/library/year"
          search={{ year: told }}
          className="flex min-h-16 items-center gap-3 rounded-button bg-film-ink px-8 text-xl font-bold text-film"
        >
          <Play />
          {m.year_play({ year: String(told) })}
        </Link>
      </FilmColours>
    </div>
  )
}

/** One row about the title that says most of the user's taste, and one from all of them. */
function Suggestions({ library }: { library: Library }) {
  const { seeds, suggestions = [] } = useSuggestions(library)
  const seed = seeds.find(({ why }) => why !== 'planned')
  const close = suggestions
    .filter(({ because }) => because === seed?.title)
    .slice(0, SHOWN)
  const row = close.length >= ROW ? close : []
  const others = suggestions
    .filter((suggestion) => !row.includes(suggestion))
    .slice(0, SHOWN)
  const heading =
    seed &&
    (seed.why === 'liked' ? m.home_because : m.home_watched)({
      title: seed.title.title,
    })
  return (
    <>
      {heading && (
        <HomeSection heading={heading} titles={row}>
          <Scroller label={heading}>
            {row.map(({ title }) => (
              <StripCard key={`${title.kind}${title.id}`} title={title} />
            ))}
          </Scroller>
        </HomeSection>
      )}
      <HomeSection
        heading={m.home_also()}
        titles={others.length >= ROW ? others : []}
        more={
          <Link to="/library/for-you" className={textLink}>
            {m.home_also_all()}
          </Link>
        }
      >
        <Scroller label={m.home_also()}>
          {others.map(({ title, because }) => (
            <StripCard
              key={`${title.kind}${title.id}`}
              title={title}
              note={m.foryou_like({ title: because.title })}
            />
          ))}
        </Scroller>
      </HomeSection>
    </>
  )
}
