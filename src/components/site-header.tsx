import { Link } from '@tanstack/react-router'
import {
  Clapperboard,
  Ellipsis,
  Library,
  MoonStar,
  Search,
  Tv,
} from 'lucide-react'

import { openPalette, preparePalette } from '@/lib/palette-state'
import { m } from '@/paraglide/messages.js'
import { LogoMark } from './logo'
import { MoreMenu } from './more-menu'

const links = [
  { to: '/films', label: m.nav_films, Icon: Clapperboard },
  { to: '/tv', label: m.nav_tv, Icon: Tv },
  { to: '/tonight', label: m.nav_tonight, Icon: MoonStar },
  { to: '/library', label: m.nav_library, Icon: Library },
] as const

const round =
  'grid size-11 place-items-center rounded-full duration-150 hover:bg-current/12 motion-safe:transition-colors'

/** Takes the colours of the page it stands on. On a phone the links are at the bottom. */
export function SiteHeader() {
  return (
    <>
      <header className="site-header top-0 isolate z-20 text-(--surface-ink) sm:sticky">
        <div className="flex h-16 items-center gap-1 gutter">
          <Link
            to="/"
            className="group mr-auto -ml-1 flex min-h-11 items-center gap-2.5 rounded-xl px-1 text-[1.3rem] font-bold tracking-[-0.035em] md:mr-5"
          >
            <LogoMark className="size-8 duration-500 ease-settle group-hover:-rotate-12 motion-safe:transition-transform" />
            Movie Night
          </Link>
          <nav
            aria-label={m.nav_main()}
            className="hidden items-center gap-1 sm:flex"
          >
            {links.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                activeOptions={{
                  exact: to !== '/library',
                  includeSearch: false,
                }}
                className="flex min-h-11 items-center rounded-full px-4 font-bold duration-150 not-aria-[current=page]:hover:bg-(--surface-ink)/12 aria-[current=page]:bg-(--surface-ink) aria-[current=page]:text-(--surface) motion-safe:transition-colors"
              >
                {label()}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            onClick={openPalette}
            onPointerEnter={preparePalette}
            onFocus={preparePalette}
            aria-keyshortcuts="Control+K Meta+K /"
            className="ml-auto hidden min-h-11 items-center gap-2.5 rounded-full px-3 font-bold inset-ring-[1.5px] inset-ring-(--surface-ink)/40 duration-150 hover:inset-ring-(--surface-ink) motion-safe:transition-shadow sm:flex lg:w-64 lg:pr-2 lg:pl-4"
          >
            <Search />
            <span className="sr-only lg:not-sr-only lg:flex-1 lg:text-left">
              {m.nav_search()}
            </span>
            <span aria-hidden="true" className="hidden lg:block">
              <kbd className="rounded-full px-2.5 py-1 font-sans text-xs inset-ring inset-ring-(--surface-ink)/40">
                Ctrl K
              </kbd>
            </span>
          </button>
          <button
            type="button"
            popoverTarget="more"
            aria-label={m.nav_more()}
            className={round}
          >
            <Ellipsis />
          </button>
        </div>
      </header>
      <MoreMenu />
      <nav
        aria-label={m.nav_main()}
        className="bottom-nav fixed inset-x-0 bottom-0 z-20 flex h-(--bar) items-start gap-1 border-t border-(--surface-ink)/12 bg-(--surface)/92 px-2 pt-1.5 text-(--surface-ink) backdrop-blur-lg sm:hidden"
      >
        {[
          ...links,
          { to: '/search', label: m.nav_search, Icon: Search } as const,
        ].map(({ to, label, Icon }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: to !== '/library', includeSearch: false }}
            className="group flex min-h-13 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[0.8125rem] font-bold"
          >
            <span className="grid h-7.5 w-14 place-items-center rounded-full duration-200 ease-settle group-active:scale-90 group-aria-[current=page]:bg-(--surface-ink) group-aria-[current=page]:text-(--surface) motion-safe:transition">
              <Icon className="size-5.5" />
            </span>
            {label()}
          </Link>
        ))}
      </nav>
    </>
  )
}
