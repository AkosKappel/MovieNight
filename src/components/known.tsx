import { Check, Eye } from 'lucide-react'

import { hasSeen, seenWith } from '@/library/faces'
import { useLibrary } from '@/library/library'
import { type Key, keyOf } from '@/library/types'
import { m } from '@/paraglide/messages.js'
import type { ListedTitle } from '@/server/tmdb/shared'

/** What the library knows of people and lists. Nothing for someone who keeps none. */

/** Where the user has seen a person before. */
export function SeenWith({ person, except }: { person: number; except?: Key }) {
  const library = useLibrary()
  const [first, ...others] = library ? seenWith(library, person, except) : []
  if (!first) return null
  return (
    <span className="mt-1.5 flex gap-1.5 text-[0.9375rem] leading-tight font-bold">
      <Eye className="mt-px size-4" />
      <span className="line-clamp-3 min-w-0 [overflow-wrap:anywhere]">
        {others.length > 0
          ? m.familiar_more({ title: first.title, count: others.length })
          : m.familiar({ title: first.title })}
      </span>
    </span>
  )
}

/** Marks a title in a list that has no card. */
export function SeenMark({ title }: { title: ListedTitle }) {
  const library = useLibrary()
  if (!library || !hasSeen(library, keyOf(title))) return null
  return (
    <span className="ml-2.5 inline-grid size-6 place-items-center rounded-full align-[-0.15em] inset-ring-2 inset-ring-current">
      <Check className="size-4" />
      <span className="sr-only">{m.seen()}</span>
    </span>
  )
}

/** How many of these films the user has seen, once it is at least one. */
export function useSeenFilms(titles: ListedTitle[]) {
  const library = useLibrary()
  if (!library) return null
  const thisYear = new Date().getFullYear()
  // Shows would count every talk show someone was a guest in.
  const films = titles.filter(
    ({ kind, year }) => kind === 'film' && year && year <= thisYear,
  )
  const seen = films.filter((film) => hasSeen(library, keyOf(film))).length
  return seen > 0 ? { seen, total: films.length } : null
}

export function SeenProgress({ seen, total }: { seen: number; total: number }) {
  return (
    <div className="grid w-full max-w-md gap-2 font-bold">
      <p>
        {seen === total
          ? m.seen_progress_all({ total })
          : m.seen_progress({ seen, total })}
      </p>
      <div
        aria-hidden="true"
        className="h-2 overflow-hidden rounded-full bg-current/25"
      >
        <div
          className="h-full rounded-full bg-current"
          style={{ width: `${(seen / total) * 100}%` }}
        />
      </div>
    </div>
  )
}
