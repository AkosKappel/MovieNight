import { Link, useHydrated } from '@tanstack/react-router'
import { type ReactNode, useId, useRef } from 'react'

import type { Undo } from '@/library/db'
import { progressOf } from '@/library/episodes'
import { edit, today, useLibrary } from '@/library/library'
import { keyOf, type Library, type Viewing } from '@/library/types'
import { m } from '@/paraglide/messages.js'
import type { ListedTitle } from '@/server/tmdb/shared'
import type { Show } from '@/server/tmdb/show'
import { FilmColours } from './film-colours'
import { Icon } from './icons'
import { Poster } from './poster'
import { toggleWatchlist } from './save-button'

const action =
  'flex min-h-14 items-center justify-center gap-2.5 rounded-button px-4 leading-tight sm:px-5 font-bold inset-ring-2 inset-ring-current/45 hover:inset-ring-current aria-pressed:inset-ring-current'

/** What the user keeps about a title: watchlist, viewings, rating, collections. */
export function YourTitle({
  title,
  seasons = [],
  children,
}: {
  title: ListedTitle
  seasons?: Show['seasons']
  /** Stands first in the row of buttons. */
  children: ReactNode
}) {
  const library = useLibrary()
  // Pressed before the script runs, a button would do nothing.
  const hydrated = useHydrated()
  const key = keyOf(title)
  const entry = library?.entries.get(key)
  const viewings = library?.viewings.get(key) ?? []
  const saved = Boolean(entry?.watchlistedAt)
  const seen = viewings.length > 0
  const addViewing = () =>
    edit(m.viewing_added({ title: title.title }), (db) =>
      db.addViewing(title, today(), seasons),
    )
  return (
    <>
      <fieldset
        disabled={!hydrated}
        aria-label={m.library_yours()}
        className="mt-7 grid grid-cols-2 gap-2.5 *:first:col-span-2 sm:flex sm:flex-wrap"
      >
        {children}
        <button
          type="button"
          aria-pressed={saved}
          onClick={() => toggleWatchlist(title, saved)}
          className={action}
        >
          {saved ? <Icon name="bookmarked" /> : <Icon name="bookmark" />}
          {m.watchlist()}
        </button>
        <button
          type="button"
          aria-pressed={seen}
          onClick={addViewing}
          className={action}
        >
          <Icon name="check" />
          {seen ? m.seen_again() : m.seen()}
        </button>
        <Collections title={title} />
      </fieldset>
      {(seen || entry?.rating) && (
        <div className="mt-5 grid max-w-2xl gap-5 rounded-art p-5 inset-ring-2 inset-ring-current/25">
          <Rating title={title} rating={entry?.rating} />
          {seen && (
            <ul className="grid gap-2">
              {viewings.map((viewing) => (
                <ViewingRow key={viewing.id} viewing={viewing} />
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  )
}

const ratings = Array.from({ length: 10 }, (_, i) => i + 1)

function Rating({ title, rating }: { title: ListedTitle; rating?: number }) {
  const name = useId()
  const rate = (value: number | undefined) =>
    edit(value ? m.rating_saved({ rating: value }) : m.rating_removed(), (db) =>
      db.setRating(title, value),
    )
  return (
    <fieldset>
      <legend className="mb-2.5 font-bold">{m.your_rating()}</legend>
      <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
        {ratings.map((value) => (
          <label
            key={value}
            className="grid min-h-11 cursor-pointer place-items-center rounded-xl font-bold inset-ring-2 inset-ring-current/30 hover:inset-ring-current has-checked:bg-film-ink has-checked:text-film has-focus-visible:outline-3 has-focus-visible:outline-offset-2"
          >
            <input
              type="radio"
              name={name}
              checked={value === rating}
              onChange={() => rate(value)}
              className="sr-only"
            />
            {value}
          </label>
        ))}
      </div>
      {rating && (
        <button
          type="button"
          onClick={() => rate(undefined)}
          className="mt-1 min-h-11 underline underline-offset-4"
        >
          {m.rating_clear()}
        </button>
      )}
    </fieldset>
  )
}

function ViewingRow({ viewing }: { viewing: Viewing }) {
  const field =
    'min-h-11 rounded-xl bg-transparent px-3 inset-ring-2 inset-ring-current/30 focus:inset-ring-current'
  const update = (changes: Parameters<typeof saveViewing>[1]) =>
    saveViewing(viewing, changes)
  return (
    <li className="flex flex-wrap items-start gap-2">
      <input
        type="date"
        aria-label={m.viewing_date()}
        max={today()}
        defaultValue={viewing.date ?? ''}
        onBlur={(event) => {
          const date = event.target.value || null
          if (date !== viewing.date) update({ date })
        }}
        className={`${field} scheme-inherit`}
      />
      <textarea
        aria-label={m.viewing_note()}
        placeholder={m.viewing_note()}
        rows={1}
        maxLength={10_000}
        defaultValue={viewing.note}
        onBlur={(event) => {
          const note = event.target.value.trim()
          if (note !== viewing.note) update({ note })
        }}
        className={`field-sizing-content min-w-40 flex-1 resize-none py-2.5 placeholder:text-current ${field}`}
      />
      <button
        type="button"
        aria-label={m.viewing_remove()}
        onClick={() =>
          edit(m.viewing_removed(), (db) => db.removeViewing(viewing))
        }
        className="grid size-11 place-items-center rounded-xl hover:inset-ring-2 hover:inset-ring-current"
      >
        <Icon name="close" />
      </button>
    </li>
  )
}

const saveViewing = (
  viewing: Viewing,
  changes: Partial<Pick<Viewing, 'date' | 'note'>>,
) =>
  edit(
    m.viewing_saved(),
    (db): Promise<Undo> => db.updateViewing(viewing, changes),
  )

function Collections({ title }: { title: ListedTitle }) {
  const library = useLibrary()
  const id = useId()
  const popover = useRef<HTMLDivElement>(null)
  const key = keyOf(title)
  const collections = library?.collections ?? []
  const count = collections.filter(({ titles }) => titles.includes(key)).length
  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        className={`col-span-2 ${action}`}
      >
        <Icon name="plus" />
        {count > 0 ? m.in_collections({ count }) : m.collection_add()}
      </button>
      <div
        ref={popover}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={m.collections()}
        className="m-auto max-h-[80dvh] w-[min(26rem,calc(100vw-2rem))] overflow-y-auto rounded-panel bg-ground p-6 text-ground-ink shadow-2xl backdrop:bg-black/50"
      >
        <h2 className="mb-4 text-3xl">{m.collections()}</h2>
        <ul className="grid gap-2">
          {collections.map(({ id, name, titles }) => (
            <li key={id}>
              <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-2xl bg-chip px-4 py-2 font-bold has-checked:bg-ground-ink has-checked:text-ground has-focus-visible:outline-3 has-focus-visible:outline-offset-2">
                <input
                  type="checkbox"
                  checked={titles.includes(key)}
                  onChange={(event) =>
                    edit(null, (db) =>
                      db.setInCollection(id, title, event.target.checked),
                    )
                  }
                  className="peer sr-only"
                />
                <span className="min-w-0 [overflow-wrap:anywhere]">{name}</span>
                <Icon
                  name="check"
                  className="hidden size-5 peer-checked:block"
                />
              </label>
            </li>
          ))}
        </ul>
        <NewCollection first={title} />
      </div>
    </>
  )
}

export function NewCollection({ first }: { first?: ListedTitle }) {
  return (
    <form
      className="mt-4 flex gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        const form = event.currentTarget
        const name = String(new FormData(form).get('name')).trim()
        if (!name) return
        edit(m.collection_created({ name }), async (db) => {
          await db.createCollection(name, first)
        })
        form.reset()
      }}
    >
      <input
        name="name"
        required
        maxLength={80}
        aria-label={m.collection_name()}
        placeholder={m.collection_name()}
        className="min-h-12 min-w-0 flex-1 rounded-2xl bg-chip px-4 placeholder:text-current/80"
      />
      <button
        type="submit"
        className="min-h-12 rounded-2xl bg-ground-ink px-5 font-bold text-ground"
      >
        {m.collection_create()}
      </button>
    </form>
  )
}

/** Where the user is in a show, and the episode to go on with. */
export function ShowProgress({ show }: { show: Show }) {
  const library = useLibrary()
  const stored = library?.titles.get(keyOf(show))
  const seen = library?.episodes.get(keyOf(show))
  if (!seen) return null
  const progress = progressOf(
    { seasons: show.seasons, lastAired: stored?.lastAired },
    seen,
  )
  const { next } = progress
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-lg">
      <p>
        {m.progress_episodes({ seen: progress.seen, aired: progress.aired })}
      </p>
      {next && (
        <Link
          to="/tv/$id/season/$number/episode/$episode"
          params={{ id: show.id, number: next.season, episode: next.number }}
          className="flex min-h-12 items-center rounded-button bg-film px-5 font-bold text-film-ink"
        >
          {m.progress_next({ season: next.season, episode: next.number })}
        </Link>
      )}
    </div>
  )
}

/** Shows that were begun and have an episode left, the latest first. */
export const showsToContinue = (library: Library) =>
  [...library.episodes.values()]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .flatMap((seen) => {
      const title = library.titles.get(seen.key)
      const next = title && progressOf(title, seen).next
      return next ? { title, next } : []
    })

/** Goes straight to the next episode. */
export function ContinueCard({
  show: { title, next },
}: {
  show: ReturnType<typeof showsToContinue>[number]
}) {
  return (
    <li className="w-[min(22rem,80vw)] snap-start">
      <FilmColours
        poster={title.poster}
        className="relative flex h-full items-center gap-4 rounded-3xl p-2 pr-4"
      >
        <Poster
          poster={title.poster}
          sizes="6rem"
          className="aspect-2/3 w-20 shrink-0 rounded-2xl"
        />
        <div className="min-w-0 flex-1">
          <h3 className="line-clamp-2 text-xl">
            <Link
              to="/tv/$id/season/$number/episode/$episode"
              params={{
                id: title.id,
                number: next.season,
                episode: next.number,
              }}
              className="outline-none after:absolute after:inset-0 after:rounded-3xl focus-visible:after:outline-3 focus-visible:after:-outline-offset-4"
            >
              {title.title}
            </Link>
          </h3>
          <p className="mt-1">
            {m.progress_next({ season: next.season, episode: next.number })}
          </p>
        </div>
        <button
          type="button"
          aria-label={m.progress_mark({
            title: title.title,
            episode: next.number,
          })}
          onClick={() =>
            edit(
              m.progress_marked({ season: next.season, episode: next.number }),
              (db) =>
                db.setEpisodesSeen(title, next.season, [next.number], true),
            )
          }
          className="relative z-1 grid size-12 shrink-0 place-items-center rounded-full bg-film-ink text-film"
        >
          <Icon name="check" />
        </button>
      </FilmColours>
    </li>
  )
}

/** Marks episodes of a season as seen, one or all of them. */
export function EpisodesSeen({
  show,
  season,
  episodes,
  all = false,
}: {
  show: ListedTitle
  season: number
  /** Numbers of the episodes shown so far. */
  episodes: number[]
  all?: boolean
}) {
  const library = useLibrary()
  if (!library || episodes.length === 0) return null
  const known = library.episodes.get(keyOf(show))?.seasons[season] ?? []
  const seen = episodes.every((number) => known.includes(number))
  return (
    <button
      type="button"
      aria-pressed={seen}
      onClick={() =>
        edit(all ? m.season_saved() : null, (db) =>
          db.setEpisodesSeen(show, season, episodes, !seen),
        )
      }
      className="flex min-h-11 items-center gap-2 rounded-button px-4 font-bold inset-ring-2 inset-ring-current/45 hover:inset-ring-current aria-pressed:bg-film aria-pressed:text-film-ink aria-pressed:inset-ring-0"
    >
      <Icon name="check" />
      {all ? m.season_seen() : m.seen()}
    </button>
  )
}
