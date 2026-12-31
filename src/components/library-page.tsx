import { Link } from '@tanstack/react-router'
import {
  ArrowDownUp,
  Bookmark,
  CalendarDays,
  ChartColumn,
  DatabaseZap,
  Eye,
  Folder,
  Globe,
  Heart,
  type LucideIcon,
  Sparkles,
} from 'lucide-react'
import type { ReactNode } from 'react'

import { useLibrary } from '@/library/library'
import type { Key, Library, StoredTitle } from '@/library/types'
import { m } from '@/paraglide/messages.js'
import { GridSkeleton } from './grid-skeleton'
import { SiteFooter } from './site-footer'
import { SiteHeader } from './site-header'
import { pageTitle, tab, tabRow } from './tabs'

const tabs = [
  { to: '/library', label: m.watchlist, Icon: Bookmark },
  { to: '/library/for-you', label: m.foryou_title, Icon: Sparkles },
  { to: '/library/coming', label: m.coming_title, Icon: CalendarDays },
  { to: '/library/seen', label: m.seen, Icon: Eye },
  { to: '/library/favourites', label: m.favourites, Icon: Heart },
  { to: '/library/collections', label: m.collections, Icon: Folder },
  { to: '/library/statistics', label: m.statistics, Icon: ChartColumn },
  { to: '/library/world', label: m.world_title, Icon: Globe },
  { to: '/library/data', label: m.library_data, Icon: ArrowDownUp },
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
        <h1
          className={`gutter pt-4 pb-5 [overflow-wrap:anywhere] ${pageTitle}`}
        >
          {heading}
        </h1>
        <nav aria-label={m.nav_library()} className={`mb-7 ${tabRow}`}>
          {tabs.map(({ to, label, Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to === '/library', includeSearch: false }}
              className={tab}
            >
              <Icon />
              {label()}
            </Link>
          ))}
        </nav>
        {library ? (
          children(library)
        ) : library === null ? (
          <Empty Icon={DatabaseZap}>{m.library_unavailable()}</Empty>
        ) : (
          <div className="gutter">
            <GridSkeleton count={5} />
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}

export function Empty({
  Icon,
  children,
  action,
}: {
  Icon: LucideIcon
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="grid justify-items-start gap-6 gutter py-8">
      <Icon className="size-12" />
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
  'inline-flex min-h-14 items-center justify-center gap-2.5 rounded-button bg-ground-ink px-6 font-bold text-ground disabled:opacity-60'
export const plainButton =
  'inline-flex min-h-12 items-center justify-center gap-2.5 rounded-button bg-chip px-5 font-bold disabled:opacity-60'
