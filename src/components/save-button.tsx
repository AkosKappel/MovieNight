import { edit, useLibrary } from '@/library/library'
import { keyOf } from '@/library/types'
import { m } from '@/paraglide/messages.js'
import type { ListedTitle } from '@/server/tmdb/shared'
import { Icon } from './icons'

export function toggleWatchlist(title: ListedTitle, saved: boolean) {
  return edit(
    saved
      ? m.watchlist_removed({ title: title.title })
      : m.watchlist_added({ title: title.title }),
    (db) => db.setWatchlisted(title, !saved),
  )
}

/** On a card: what the library knows of the title, and a way to save it. */
export function CardMarks({ title }: { title: ListedTitle }) {
  const library = useLibrary()
  if (!library) return null
  const key = keyOf(title)
  const saved = Boolean(library.entries.get(key)?.watchlistedAt)
  const mark =
    'absolute top-4 z-1 grid size-11 place-items-center rounded-full bg-film-deep text-white'
  return (
    <>
      {library.viewings.has(key) && (
        <span className={`left-4 ${mark}`}>
          <Icon name="check" />
          <span className="sr-only">{m.seen()}</span>
        </span>
      )}
      <button
        type="button"
        aria-pressed={saved}
        aria-label={m.watchlist_toggle({ title: title.title })}
        onClick={() => toggleWatchlist(title, saved)}
        // Where there is a pointer, it waits for one.
        className={`right-4 duration-150 focus-visible:opacity-100 focus-visible:outline-white motion-safe:transition-opacity ${mark} ${saved ? '' : 'pointer-fine:opacity-0 pointer-fine:group-focus-within:opacity-100 pointer-fine:group-hover:opacity-100'}`}
      >
        {saved ? <Icon name="bookmarked" /> : <Icon name="bookmark" />}
      </button>
    </>
  )
}
