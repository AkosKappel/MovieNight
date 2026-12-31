import { Link, type LinkProps } from '@tanstack/react-router'
import {
  ArrowUp,
  Clapperboard,
  Info,
  Library,
  type LucideIcon,
  MoonStar,
  Settings,
  Tv,
} from 'lucide-react'

import tmdbLogo from '@/assets/tmdb.svg'
import { scrollBehaviour } from '@/lib/motion'
import { m } from '@/paraglide/messages.js'
import { LogoMark } from './logo'

const groups: {
  heading: () => string
  Icon: LucideIcon
  links: { label: () => string; to: LinkProps['to']; search?: object }[]
}[] = [
  {
    heading: m.nav_films,
    Icon: Clapperboard,
    links: [
      { label: m.list_popular, to: '/films' },
      { label: m.list_trending, to: '/films', search: { list: 'trending' } },
      {
        label: m.list_top_rated,
        to: '/films',
        search: { list: 'top-rated' },
      },
      {
        label: m.list_in_cinemas,
        to: '/films',
        search: { list: 'in-cinemas' },
      },
      { label: m.list_upcoming, to: '/films', search: { list: 'upcoming' } },
    ],
  },
  {
    heading: m.nav_tv,
    Icon: Tv,
    links: [
      { label: m.list_popular, to: '/tv' },
      { label: m.list_trending, to: '/tv', search: { list: 'trending' } },
      { label: m.list_top_rated, to: '/tv', search: { list: 'top-rated' } },
      { label: m.list_on_air, to: '/tv', search: { list: 'on-air' } },
      { label: m.people_popular, to: '/people' },
    ],
  },
  {
    heading: m.home_together,
    Icon: MoonStar,
    links: [
      { label: m.evening_title, to: '/tonight' },
      { label: m.double_title, to: '/tonight', search: { plan: 'double' } },
      { label: m.room_title, to: '/room' },
      { label: m.marathon_title, to: '/marathon' },
      { label: m.compare_title, to: '/compare' },
      { label: m.degrees_title, to: '/degrees' },
      { label: m.guess_title, to: '/guess' },
    ],
  },
  {
    heading: m.library_yours,
    Icon: Library,
    links: [
      { label: m.watchlist, to: '/library' },
      { label: m.foryou_title, to: '/library/for-you' },
      { label: m.coming_title, to: '/library/coming' },
      { label: m.seen, to: '/library/seen' },
      { label: m.favourites, to: '/library/favourites' },
      { label: m.collections, to: '/library/collections' },
      { label: m.statistics, to: '/library/statistics' },
      { label: m.world_title, to: '/library/world' },
    ],
  },
]

const link =
  'flex min-h-11 items-center font-normal opacity-80 decoration-2 underline-offset-4 hover:underline hover:opacity-100'
const pill =
  'flex min-h-12 items-center gap-2.5 rounded-full bg-current/10 px-5 text-base font-bold duration-150 hover:bg-current/20 motion-safe:transition-colors'

/** Holds the notice TMDB's terms ask for on every page that shows its data. */
export function SiteFooter({
  edge = true,
}: {
  /** The line above it, unless it stands on a panel of its own. */
  edge?: boolean
}) {
  return (
    <footer className="overflow-clip gutter">
      <div
        className={`grid gap-x-8 gap-y-10 ${edge ? 'border-t border-current/20' : ''} pt-12 pb-8 lg:grid-cols-[1.3fr_3fr]`}
      >
        <div className="grid content-start justify-items-start gap-4">
          <LogoMark className="size-12" />
          <p className="max-w-[24ch] text-2xl leading-tight font-bold tracking-tight text-balance">
            {m.footer_claim()}
          </p>
        </div>
        <nav
          aria-label={m.nav_footer()}
          className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4"
        >
          {groups.map(({ heading, Icon, links }) => (
            <div key={heading()}>
              <h2 className="mb-2 flex items-center gap-2.5 text-xl tracking-tight">
                <Icon />
                {heading()}
              </h2>
              <ul>
                {links.map(({ label, ...to }) => (
                  <li key={label()}>
                    <Link {...(to as LinkProps)} className={link}>
                      {label()}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-2 border-t border-current/20 py-5 text-sm">
        <a href="https://www.themoviedb.org" className="rounded py-3">
          <img src={tmdbLogo} alt="TMDB" width={92} height={12} />
        </a>
        {/* In the words TMDB asks for, whatever the language of the page. */}
        <p lang="en" className="max-w-[62ch] flex-1 basis-72">
          This application uses TMDB and the TMDB APIs but is not endorsed,
          certified, or otherwise approved by TMDB.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link to="/settings" className={pill}>
            <Settings />
            {m.footer_settings()}
          </Link>
          <Link to="/credits" className={pill}>
            <Info />
            {m.footer_credits()}
          </Link>
        </div>
      </div>
      <div className="@container">
        <p
          aria-hidden="true"
          className="closing pointer-events-none -mb-[0.16em] text-center text-[20cqw] leading-[0.95] font-bold tracking-[-0.065em] whitespace-nowrap select-none"
        >
          Movie Night
        </p>
      </div>
      <button
        type="button"
        aria-label={m.to_top()}
        className="to-top fixed right-4 bottom-[calc(var(--bar)+1rem)] z-10 size-13 place-items-center rounded-full bg-ground-ink text-ground shadow-xl ring-1 ring-ground/20 sm:right-6"
        onClick={() => {
          window.scrollTo({
            top: 0,
            behavior: scrollBehaviour(),
          })
          document.getElementById('main')?.focus({ preventScroll: true })
        }}
      >
        <ArrowUp />
      </button>
    </footer>
  )
}
