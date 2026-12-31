import { createFileRoute, Link } from '@tanstack/react-router'
import {
  AlarmClock,
  Columns2,
  MoonStar,
  ScanEye,
  ThumbsUp,
  Waypoints,
} from 'lucide-react'

import { FestivalPanel } from '@/components/festival-panel'
import { FilmColours } from '@/components/film-colours'
import { GenreLinks } from '@/components/genre-links'
import { HomeLibrary } from '@/components/home-library'
import { HomeSection } from '@/components/home-section'
import { Poster } from '@/components/poster'
import { CardMarks } from '@/components/save-button'
import { Scroller } from '@/components/scroller'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { StripCard, TitleLink } from '@/components/title-link'
import {
  PersonLink,
  sectionHeading,
  textLink,
} from '@/components/title-sections'
import { formatRating } from '@/lib/format'
import { pageHead } from '@/lib/head'
import { m } from '@/paraglide/messages.js'
import { getHome } from '@/server/titles.functions'
import type { ListedTitle } from '@/server/tmdb/shared'

export const Route = createFileRoute('/')({
  loader: () => getHome(),
  head: () =>
    pageHead(m.home_title(), {
      path: '/',
      data: { '@type': 'WebSite', name: 'Movie Night' },
    }),
  component: HomePage,
})

function HomePage() {
  const {
    trending,
    cinemas,
    onAir,
    topRated,
    upcoming,
    people,
    mine,
    services,
    festival,
    festive,
  } = Route.useLoaderData()
  return (
    <>
      <SiteHeader />
      <main id="main" tabIndex={-1} className="outline-none">
        {/* Leaves the next heading in sight, so the page does not look finished. */}
        <div className="flex h-[calc(100dvh-8rem)] max-h-[66rem] min-h-150 flex-col">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gutter pt-1 pb-4">
            <h1 className="text-[clamp(1.75rem,3.4vw,3.25rem)]">
              {m.home_trending()}
            </h1>
            <Link
              to="/films"
              search={{ list: 'trending' }}
              className={textLink}
            >
              {m.home_trending_all()}
            </Link>
          </div>
          <ul className="flex min-h-0 flex-1 snap-x snap-mandatory [scrollbar-width:none] gap-2.5 overflow-x-auto px-4 pb-3 lg:mx-auto lg:w-full lg:max-w-[112rem] lg:overflow-visible lg:px-2.5">
            {trending.map((title) => (
              <TrendingPanel key={`${title.kind}${title.id}`} title={title} />
            ))}
          </ul>
        </div>
        <div className="grid grid-cols-1 gap-[clamp(3.5rem,8vw,7rem)] pt-8 pb-16">
          {festival && festive.length > 0 && (
            <FestivalPanel festival={festival} titles={festive} />
          )}
          <HomeSection
            heading={m.home_cinemas()}
            titles={cinemas}
            more={
              <Link
                to="/films"
                search={{ list: 'in-cinemas' }}
                className={textLink}
              >
                {m.home_cinemas_all()}
              </Link>
            }
          >
            <Scroller label={m.home_cinemas()}>
              {cinemas.map((title) => (
                <StripCard key={title.id} title={title} />
              ))}
            </Scroller>
          </HomeSection>
          <Together />
          <HomeLibrary services={services} />
          <HomeSection
            heading={m.home_mine()}
            titles={mine}
            more={
              <Link to="/films" search={{ services }} className={textLink}>
                {m.home_mine_all()}
              </Link>
            }
          >
            <Scroller label={m.home_mine()}>
              {mine.map((title) => (
                <StripCard key={title.id} title={title} />
              ))}
            </Scroller>
            <p className="gutter text-sm">{m.justwatch()}</p>
          </HomeSection>
          <section aria-labelledby="genres" className="grid gap-5 gutter">
            <h2 id="genres" className={sectionHeading}>
              {m.home_genres()}
            </h2>
            <GenreLinks kind="film" />
          </section>
          <HomeSection
            heading={m.home_tv()}
            titles={onAir}
            more={
              <Link to="/tv" search={{ list: 'on-air' }} className={textLink}>
                {m.home_tv_all()}
              </Link>
            }
          >
            <Scroller label={m.home_tv()}>
              {onAir.map((title) => (
                <StripCard key={title.id} title={title} />
              ))}
            </Scroller>
          </HomeSection>
          <HomeSection
            heading={m.home_top()}
            titles={topRated}
            more={
              <Link
                to="/films"
                search={{ list: 'top-rated' }}
                className={textLink}
              >
                {m.home_top_all()}
              </Link>
            }
          >
            <Ranking titles={topRated} />
          </HomeSection>
          <HomeSection
            heading={m.home_upcoming()}
            titles={upcoming}
            more={
              <Link
                to="/films"
                search={{ list: 'upcoming' }}
                className={textLink}
              >
                {m.home_upcoming_all()}
              </Link>
            }
          >
            <Scroller label={m.home_upcoming()}>
              {upcoming.map((title) => (
                <StripCard key={title.id} title={title} />
              ))}
            </Scroller>
          </HomeSection>
          <HomeSection
            heading={m.people_popular()}
            titles={people}
            more={
              <Link to="/people" className={textLink}>
                {m.home_people_all()}
              </Link>
            }
          >
            <Scroller label={m.people_popular()}>
              {people.map((person) => (
                <li
                  key={person.id}
                  className="w-[clamp(8.25rem,13vw,11.5rem)] snap-start leading-tight"
                >
                  <PersonLink person={person} />
                </li>
              ))}
            </Scroller>
          </HomeSection>
        </div>
      </main>
      <SiteFooter />
    </>
  )
}

/** What the app can do besides showing films, in its own neutral colours. */
function Together() {
  const tiles = [
    {
      to: '/tonight',
      Icon: MoonStar,
      name: m.evening_title(),
      text: m.evening_intro(),
    },
    { to: '/room', Icon: ThumbsUp, name: m.room_title(), text: m.room_tile() },
    {
      to: '/marathon',
      Icon: AlarmClock,
      name: m.marathon_title(),
      text: m.marathon_tile(),
    },
    {
      to: '/compare',
      Icon: Columns2,
      name: m.compare_title(),
      text: m.compare_tile(),
    },
    {
      to: '/degrees',
      Icon: Waypoints,
      name: m.degrees_title(),
      text: m.degrees_tile(),
    },
    {
      to: '/guess',
      Icon: ScanEye,
      name: m.guess_title(),
      text: m.guess_tile(),
    },
  ] as const
  return (
    <nav
      aria-label={m.home_together()}
      className="grid gap-2.5 px-4 sm:grid-cols-2 lg:mx-auto lg:w-full lg:max-w-[112rem] lg:grid-cols-3 lg:px-2.5"
    >
      {tiles.map(({ to, Icon, name, text }) => (
        <Link
          key={to}
          to={to}
          className="reveal group flex flex-col gap-3 rounded-panel bg-chip p-6 duration-200 ease-settle hover:bg-ground-ink hover:text-ground motion-safe:transition-colors md:min-h-64"
        >
          <Icon
            strokeWidth={1.75}
            className="mb-auto size-12 duration-500 ease-settle group-hover:scale-110 group-hover:-rotate-12 motion-safe:transition-transform md:size-16"
          />
          <span className="text-[clamp(1.75rem,3vw,2.75rem)] leading-[0.95] font-bold tracking-[-0.045em]">
            {name}
          </span>
          <span className="max-w-[36ch] text-lg leading-snug text-pretty">
            {text}
          </span>
        </Link>
      ))}
    </nav>
  )
}

function Ranking({ titles }: { titles: ListedTitle[] }) {
  return (
    <ol className="grid grid-cols-1 gap-x-3 gap-y-3 gutter md:grid-flow-col md:grid-cols-2 md:grid-rows-5">
      {titles.map((title, i) => (
        <li key={title.id} className="reveal">
          <TitleLink title={title} className="group block rounded-3xl">
            <FilmColours
              poster={title.poster}
              className="flex items-center gap-4 rounded-3xl p-2 pr-5 duration-200 ease-settle group-hover:translate-x-1 motion-safe:transition-transform"
            >
              <Poster
                poster={title.poster}
                sizes="5rem"
                className="aspect-square w-20 shrink-0 rounded-2xl"
              />
              <span className="w-[1.2em] shrink-0 text-center text-[clamp(2.25rem,4vw,3.5rem)] leading-none font-bold tracking-[-0.06em]">
                {i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-[clamp(1.15rem,1.8vw,1.6rem)] leading-[1.05] font-bold tracking-tight">
                  {title.title}
                </span>
                {title.year}
              </span>
              {title.rating && (
                <span className="text-2xl font-bold tracking-tight">
                  <span className="sr-only">{m.rated()} </span>
                  {formatRating(title.rating)}
                </span>
              )}
            </FilmColours>
          </TitleLink>
        </li>
      ))}
    </ol>
  )
}

function TrendingPanel({
  title,
}: {
  title: ListedTitle & { overview: string | null }
}) {
  return (
    <li className="flex shrink-0 basis-[calc(100vw-3rem)] snap-center duration-500 ease-settle motion-safe:transition-[flex-grow] sm:basis-96 lg:min-w-0 lg:shrink lg:grow lg:basis-0 lg:focus-within:grow-[1.4] lg:hover:grow-[1.4]">
      <FilmColours
        poster={title.poster}
        className="group relative flex w-full flex-col rounded-panel"
      >
        <Poster
          poster={title.poster}
          sizes="(min-width: 1024px) 45vw, (min-width: 640px) 24rem, 90vw"
          eager
          className="m-3 mb-0 min-h-0 w-[calc(100%-1.5rem)] flex-1 rounded-art"
        />
        <div className="grid gap-2.5 p-5 sm:p-6">
          <h2 className="text-[clamp(2rem,3.1vw,3.25rem)] leading-[0.98]">
            <TitleLink
              title={title}
              className="outline-none after:absolute after:inset-0 after:rounded-panel focus-visible:after:outline-3 focus-visible:after:-outline-offset-8"
            >
              {title.title}
            </TitleLink>
          </h2>
          {title.overview && (
            <p className="line-clamp-2 max-w-[48ch]">{title.overview}</p>
          )}
          <div className="mt-1 flex items-center justify-between gap-4">
            <p className="text-2xl font-bold tracking-tight">{title.year}</p>
            <span
              aria-hidden="true"
              className="flex min-h-12 items-center rounded-button bg-film-ink px-6 font-bold text-film duration-150 group-hover:scale-103 group-active:scale-97 motion-safe:transition-transform"
            >
              {title.kind === 'film' ? m.home_see_film() : m.home_see_show()}
            </span>
          </div>
        </div>
        <CardMarks title={title} />
      </FilmColours>
    </li>
  )
}
