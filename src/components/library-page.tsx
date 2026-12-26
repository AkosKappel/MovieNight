import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { useLibrary } from '@/library/library'
import type { Key, Library, StoredTitle } from '@/library/types'
import { m } from '@/paraglide/messages.js'
import { SiteFooter } from './site-footer'
import { SiteHeader } from './site-header'
import { cardGrid } from './title-link'

const tabs = [
  { to: '/library', label: m.watchlist },
  { to: '/library/seen', label: m.seen },
  { to: '/library/collections', label: m.collections },
  { to: '/library/statistics', label: m.statistics },
  { to: '/library/data', label: m.library_data },
] as const

export function LibraryPage({
  heading,
  children,
}: {
  heading: string
  children: (library: Library) => ReactNode
}) {
  const library = useLibrary()
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main
        id="main"
        tabIndex={-1}
        className="grid flex-1 grid-cols-1 content-start pb-16 outline-none"
      >
        <h1 className="gutter pt-4 pb-5 text-[clamp(2.75rem,8vw,7.5rem)] leading-[0.9] tracking-[-0.055em] [overflow-wrap:anywhere]">
          {heading}
        </h1>
        <nav
          aria-label={m.nav_library()}
          className="flex [scrollbar-width:none] gap-x-6 overflow-x-auto gutter pb-7"
        >
          {tabs.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === '/library', includeSearch: false }}
              className="flex min-h-11 shrink-0 items-center text-lg font-bold decoration-3 underline-offset-8 hover:underline aria-[current=page]:underline"
            >
              {label()}
            </Link>
          ))}
        </nav>
        {library ? (
          children(library)
        ) : library === null ? (
          <Empty>{m.library_unavailable()}</Empty>
        ) : (
          <div role="status" className={`gutter ${cardGrid}`}>
            <span className="sr-only">{m.loading()}</span>
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="aspect-[2/3.5] rounded-3xl bg-chip motion-safe:animate-pulse"
              />
            ))}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}

export function Empty({
  children,
  action,
}: {
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="grid justify-items-start gap-6 gutter py-8">
      <p className="max-w-[44ch] text-2xl leading-snug font-bold tracking-tight text-pretty">
        {children}
      </p>
      {action}
    </div>
  )
}

/** The titles that are known; a new one can take a moment. */
export const titlesOf = (library: Library, keys: Iterable<Key>) =>
  [...keys].flatMap(
    (key): StoredTitle | StoredTitle[] => library.titles.get(key) ?? [],
  )

export const mainButton =
  'inline-flex min-h-14 items-center justify-center rounded-button bg-ground-ink px-6 font-bold text-ground disabled:opacity-60'
export const plainButton =
  'inline-flex min-h-12 items-center justify-center rounded-button bg-chip px-5 font-bold disabled:opacity-60'
