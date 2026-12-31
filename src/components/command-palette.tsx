import { Autocomplete } from '@base-ui/react/autocomplete'
import { type NavigateOptions, useNavigate } from '@tanstack/react-router'
import {
  AlarmClock,
  Bookmark,
  CalendarDays,
  ChartColumn,
  Clapperboard,
  Clock,
  Columns2,
  CornerDownLeft,
  Eye,
  Folder,
  Globe,
  Heart,
  House,
  Languages,
  LoaderCircle,
  type LucideIcon,
  Monitor,
  Moon,
  MoonStar,
  ScanEye,
  Search,
  Settings,
  Sparkles,
  Sun,
  ThumbsUp,
  Ticket,
  Tv,
  UsersRound,
  Waypoints,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import type { Kind } from '@/lib/browse'
import { languageNames, plain } from '@/lib/format'
import { closePalette } from '@/lib/palette-state'
import { rememberSearch, useRecentSearches } from '@/lib/recent-searches'
import { setTheme } from '@/lib/theme'
import { useLibrary } from '@/library/library'
import { m } from '@/paraglide/messages.js'
import { getLocale, locales, setLocale } from '@/paraglide/runtime.js'
import { searchAll } from '@/server/titles.functions'
import type { SearchResults } from '@/server/tmdb/lists'
import { FilmColours } from './film-colours'
import { Portrait } from './portrait'
import { Poster } from './poster'

const TYPING_PAUSE_MS = 180
const TITLES_SHOWN = 6
const PEOPLE_SHOWN = 3
const FROM_LIBRARY = 3

interface Entry {
  id: string
  label: string
  detail?: string | number | null
  Icon?: LucideIcon
  /** A title shows its poster and takes its colours while it is chosen. */
  poster?: string | null
  photo?: string | null
  run: () => void
}
interface Group {
  value: string
  items: Entry[]
}

export default function CommandPalette({ open }: { open: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [text, setText] = useState('')
  const [wasOpen, setWasOpen] = useState(false)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setText('')
  }
  useEffect(() => {
    if (open) dialog.current?.showModal()
    else dialog.current?.close()
  }, [open])

  const query = text.trim()
  const { results, state } = useResults(open ? query : '')
  const groups = [...useCommands(query), ...useFound(query, results)].filter(
    ({ items }) => items.length > 0,
  )

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: Escape does the same
    <dialog
      ref={dialog}
      aria-label={m.palette_label()}
      onClose={closePalette}
      onClick={({ target, currentTarget }) =>
        target === currentTarget && currentTarget.close()
      }
      className="modal mx-auto mt-[min(12dvh,7rem)] w-[min(44rem,calc(100vw-1.5rem))] max-w-none overflow-hidden rounded-panel bg-ground text-ground-ink shadow-2xl"
    >
      <Autocomplete.Root
        inline
        open
        items={groups}
        mode="none"
        value={text}
        onValueChange={(value, { reason }) =>
          reason !== 'item-press' && setText(value)
        }
        itemToStringValue={(entry: Entry) => entry.label}
        autoHighlight="always"
        keepHighlight
      >
        <div className="flex items-center gap-3 border-b border-ground-ink/15 px-5">
          <Search className="size-6" />
          <Autocomplete.Input
            aria-label={m.palette_label()}
            placeholder={m.palette_placeholder()}
            maxLength={100}
            className="min-h-17 w-0 flex-1 bg-transparent text-xl font-bold tracking-tight outline-none placeholder:font-medium placeholder:text-current/75"
          />
          {state === 'loading' && (
            <LoaderCircle className="motion-safe:animate-spin" />
          )}
          <button
            type="button"
            onClick={closePalette}
            className="min-h-11 rounded-xl px-2 text-sm font-bold hover:bg-chip"
          >
            {m.close()}
          </button>
        </div>
        <Autocomplete.Status className="px-6 not-empty:pt-4">
          {state === 'failed' && m.palette_failed()}
          {state === 'done' &&
            query &&
            !results?.titles.length &&
            !results?.people.length &&
            m.search_empty({ query })}
        </Autocomplete.Status>
        <Autocomplete.List className="max-h-[min(32rem,calc(88dvh-9rem))] scroll-py-2 overflow-y-auto overscroll-contain p-2.5 outline-none">
          {(group: Group) => (
            <Autocomplete.Group
              key={group.value}
              items={group.items}
              className="pb-2"
            >
              <Autocomplete.GroupLabel className="px-3 pt-2 pb-1.5 text-sm font-bold">
                {group.value}
              </Autocomplete.GroupLabel>
              <Autocomplete.Collection>
                {(entry: Entry) => (
                  <Autocomplete.Item
                    key={entry.id}
                    value={entry}
                    onClick={() => {
                      closePalette()
                      entry.run()
                    }}
                    className="group cursor-pointer rounded-2xl outline-none select-none"
                  >
                    <EntryRow entry={entry} />
                  </Autocomplete.Item>
                )}
              </Autocomplete.Collection>
            </Autocomplete.Group>
          )}
        </Autocomplete.List>
      </Autocomplete.Root>
    </dialog>
  )
}

function EntryRow({ entry }: { entry: Entry }) {
  const { label, detail, Icon, poster, photo } = entry
  const text = (
    <>
      <span className="min-w-0 flex-1">
        <strong className="line-clamp-2 leading-tight">{label}</strong>
        {detail && <span className="block text-sm leading-snug">{detail}</span>}
      </span>
      <CornerDownLeft className="invisible size-4.5 group-data-highlighted:visible" />
    </>
  )
  const row = 'flex min-h-13 items-center gap-3.5 rounded-2xl pr-4'
  if (poster !== undefined)
    return (
      <FilmColours
        poster={poster}
        className={`${row} p-1.5 group-not-data-highlighted:bg-transparent group-not-data-highlighted:text-ground-ink`}
      >
        <Poster
          poster={poster}
          sizes="2.75rem"
          className="aspect-2/3 w-11 shrink-0 rounded-lg"
        />
        {text}
      </FilmColours>
    )
  return (
    <div className={`${row} p-1.5 group-data-highlighted:bg-chip`}>
      {photo !== undefined ? (
        <Portrait
          name={label}
          photo={photo}
          sizes="2.75rem"
          className="size-11 shrink-0 rounded-full"
        />
      ) : (
        Icon && (
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-chip group-data-highlighted:bg-ground-ink group-data-highlighted:text-ground">
            <Icon />
          </span>
        )
      )}
      {text}
    </div>
  )
}

/** TMDB's answer to what was typed, a moment after the last letter. */
function useResults(query: string) {
  const [answer, setAnswer] = useState<{
    query: string
    results?: SearchResults
  }>()
  useEffect(() => {
    if (!query) return
    let current = true
    const timer = setTimeout(
      () =>
        searchAll({ data: { q: query } }).then(
          (results) => current && setAnswer({ query, results }),
          () => current && setAnswer({ query }),
        ),
      TYPING_PAUSE_MS,
    )
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [query])
  const known = answer?.query === query
  return {
    // The last answer stays until the next one, so that the list does not blink.
    results: query ? answer?.results : undefined,
    state: !query
      ? 'idle'
      : !known
        ? 'loading'
        : answer?.results
          ? 'done'
          : 'failed',
  } as const
}

const matches = (query: string, ...texts: string[]) => {
  const words = plain(query).split(/\s+/)
  const all = plain(texts.join(' '))
  return words.every((word) => all.includes(word))
}

/** Pages and settings, and before anything is typed the latest searches. */
function useCommands(query: string): Group[] {
  const navigate = useNavigate()
  const recent = useRecentSearches()
  const page = (
    label: string,
    Icon: LucideIcon,
    to: NavigateOptions,
  ): Entry => ({
    id: `page ${label}`,
    label,
    Icon,
    run: () => navigate(to),
  })
  const pages = [
    page(m.home(), House, { to: '/' }),
    page(m.nav_films(), Clapperboard, { to: '/films' }),
    page(m.home_cinemas(), Ticket, {
      to: '/films',
      search: { list: 'in-cinemas' },
    }),
    page(m.nav_tv(), Tv, { to: '/tv' }),
    page(m.evening_title(), MoonStar, { to: '/tonight' }),
    page(m.room_title(), ThumbsUp, { to: '/room' }),
    page(m.marathon_title(), AlarmClock, { to: '/marathon' }),
    page(m.compare_title(), Columns2, { to: '/compare' }),
    page(m.watchlist(), Bookmark, { to: '/library' }),
    page(m.foryou_title(), Sparkles, { to: '/library/for-you' }),
    page(m.coming_title(), CalendarDays, { to: '/library/coming' }),
    page(m.seen(), Eye, { to: '/library/seen' }),
    page(m.favourites(), Heart, { to: '/library/favourites' }),
    page(m.collections(), Folder, { to: '/library/collections' }),
    page(m.statistics(), ChartColumn, { to: '/library/statistics' }),
    page(m.world_title(), Globe, { to: '/library/world' }),
    page(m.degrees_title(), Waypoints, { to: '/degrees' }),
    page(m.guess_title(), ScanEye, { to: '/guess' }),
    page(m.people_popular(), UsersRound, { to: '/people' }),
    page(m.settings_title(), Settings, { to: '/settings' }),
  ]
  const switches: Entry[] = [
    ...(
      [
        ['light', m.theme_light(), Sun],
        ['dark', m.theme_dark(), Moon],
        ['system', m.theme_system(), Monitor],
      ] as const
    ).map(([theme, label, Icon]) => ({
      id: `theme ${theme}`,
      label,
      detail: m.settings_theme(),
      Icon,
      run: () => setTheme(theme),
    })),
    ...locales
      .filter((locale) => locale !== getLocale())
      .map((locale) => ({
        id: `language ${locale}`,
        label: languageNames[locale],
        detail: m.settings_language(),
        Icon: Languages,
        run: () => {
          setLocale(locale)
        },
      })),
  ]
  const fitting = (entries: Entry[]) =>
    query
      ? entries
          .filter(({ label, detail }) =>
            matches(query, label, `${detail ?? ''}`),
          )
          .slice(0, 4)
      : entries
  return [
    {
      value: m.search_recent(),
      items: query
        ? []
        : recent.map((search) => ({
            id: `recent ${search}`,
            label: search,
            Icon: Clock,
            run: () => navigate({ to: '/search', search: { q: search } }),
          })),
    },
    { value: m.palette_pages(), items: fitting(pages) },
    { value: m.settings_title(), items: fitting(switches) },
  ]
}

/** Titles of the user's own library first; they are there without a connection too. */
function useFound(query: string, results: SearchResults | undefined): Group[] {
  const navigate = useNavigate()
  const library = useLibrary()
  if (!query) return []
  const title = (
    {
      kind,
      id,
      title,
      year,
      poster,
    }: {
      kind: Kind
      id: number
      title: string
      year: number | null
      poster: string | null
    },
    from: string,
  ): Entry => ({
    id: `${from} ${kind} ${id}`,
    label: title,
    detail: [kind === 'film' ? m.film() : m.tv_show(), year]
      .filter(Boolean)
      .join(', '),
    poster,
    run: () => {
      rememberSearch(query)
      navigate({
        to: kind === 'film' ? '/film/$id' : '/tv/$id',
        params: { id },
      })
    },
  })
  const own = [...(library?.titles.values() ?? [])]
    .filter((one) => matches(query, one.title))
    .slice(0, FROM_LIBRARY)
  const isOwn = (kind: Kind, id: number) =>
    own.some((one) => one.kind === kind && one.id === id)
  return [
    { value: m.library_yours(), items: own.map((one) => title(one, 'own')) },
    {
      value: m.search_titles(),
      items: (results?.titles ?? [])
        .filter(({ kind, id }) => !isOwn(kind, id))
        .slice(0, TITLES_SHOWN)
        .map((one) => title(one, 'title')),
    },
    {
      value: m.people(),
      items: (results?.people ?? [])
        .slice(0, PEOPLE_SHOWN)
        .map(({ id, name, role, photo }) => ({
          id: `person ${id}`,
          label: name,
          detail: role,
          photo,
          run: () => {
            rememberSearch(query)
            navigate({ to: '/person/$id', params: { id } })
          },
        })),
    },
    {
      value: m.nav_search(),
      items: [
        {
          id: 'search',
          label: m.palette_all({ query }),
          Icon: Search,
          run: () => {
            rememberSearch(query)
            navigate({ to: '/search', search: { q: query } })
          },
        },
      ],
    },
  ]
}
