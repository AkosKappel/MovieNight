import Dexie, { type EntityTable, liveQuery } from 'dexie'

import type { ListedTitle } from '@/server/tmdb/shared'
import type { ImportJob } from './letterboxd-import'
import {
  type Collection,
  type Entry,
  type FavouritePerson,
  type Key,
  keyOf,
  type Library,
  type SeenEpisodes,
  type StoredTitle,
  type Viewing,
} from './types'

/** Every change to the library goes through this file. */
export const db = new Dexie('movienight') as Dexie & {
  titles: EntityTable<StoredTitle, 'key'>
  entries: EntityTable<Entry, 'key'>
  viewings: EntityTable<Viewing, 'id'>
  episodes: EntityTable<SeenEpisodes, 'key'>
  collections: EntityTable<Collection, 'id'>
  jobs: EntityTable<ImportJob, 'id'>
  people: EntityTable<FavouritePerson, 'id'>
}
db.version(1).stores({
  titles: 'key',
  entries: 'key',
  viewings: 'id, key',
  episodes: 'key',
  collections: 'id',
  jobs: 'id',
})

// Titles stored before faces and services were kept are fetched again.
db.version(2)
  .stores({})
  .upgrade((change) =>
    change.table('titles').toCollection().modify({ fetchedAt: 0 }),
  )

export type Undo = () => Promise<unknown>

/**
 * The whole library, again after every change, in this tab or another.
 * Reads everything each time, which stays fast up to a few thousand titles.
 */
export const watchLibrary = (
  onChange: (library: Library) => void,
  onError: () => void,
) => liveQuery(readLibrary).subscribe(onChange, onError)

export async function readLibrary(): Promise<Library> {
  const [titles, entries, viewings, episodes, collections, people] =
    await Promise.all([
      db.titles.toArray(),
      db.entries.toArray(),
      db.viewings.toArray(),
      db.episodes.toArray(),
      db.collections.toArray(),
      db.people.toArray(),
    ])
  const byKey = <T extends { key: Key }>(rows: T[]) =>
    new Map(rows.map((row) => [row.key, row]))
  return {
    titles: byKey(titles),
    entries: byKey(entries),
    viewings: Map.groupBy(
      viewings.toSorted((a, b) => (b.date ?? '').localeCompare(a.date ?? '')),
      ({ key }) => key,
    ),
    episodes: byKey(episodes),
    collections: collections.toSorted((a, b) =>
      a.createdAt.localeCompare(b.createdAt),
    ),
    people: people.toSorted((a, b) =>
      b.favouriteAt.localeCompare(a.favouriteAt),
    ),
  }
}

/** Runs a change to what the user keeps about one title. The result takes it back. */
function change(key: Key, work: () => Promise<unknown>): Promise<Undo> {
  const tables = [db.titles, db.entries, db.viewings, db.episodes]
  return db.transaction('rw', tables, async () => {
    const entry = await db.entries.get(key)
    const viewings = await db.viewings.where({ key }).toArray()
    const episodes = await db.episodes.get(key)
    await work()
    return () =>
      db.transaction('rw', tables, async () => {
        await db.entries.delete(key)
        await db.viewings.where({ key }).delete()
        await db.episodes.delete(key)
        if (entry) await db.entries.put(entry)
        await db.viewings.bulkPut(viewings)
        if (episodes) await db.episodes.put(episodes)
      })
  })
}

/** Keeps enough of a title to show it; the rest is fetched later. */
async function remember(title: ListedTitle) {
  const key = keyOf(title)
  if (await db.titles.get(key)) return
  const { kind, id, year, rating, poster } = title
  await db.titles.add({
    ...{ key, kind, id, year, rating, poster },
    title: title.title,
    fetchedAt: 0,
  })
}

async function updateEntry(key: Key, changes: Partial<Entry>) {
  const { key: _, ...rest } = { ...(await db.entries.get(key)), ...changes }
  const kept = Object.entries(rest).filter(([, value]) => value !== undefined)
  if (kept.length === 0) await db.entries.delete(key)
  else await db.entries.put({ key, ...Object.fromEntries(kept) })
}

export const setWatchlisted = (title: ListedTitle, on: boolean) =>
  change(keyOf(title), async () => {
    await remember(title)
    await updateEntry(keyOf(title), {
      watchlistedAt: on ? new Date().toISOString() : undefined,
    })
  })

export const setRating = (title: ListedTitle, rating: number | undefined) =>
  change(keyOf(title), async () => {
    await remember(title)
    await updateEntry(keyOf(title), { rating })
  })

export const setFavourite = (title: ListedTitle, on: boolean) =>
  change(keyOf(title), async () => {
    await remember(title)
    await updateEntry(keyOf(title), {
      favouriteAt: on ? new Date().toISOString() : undefined,
    })
  })

export const setFavouritePerson = (
  { id, name, photo }: Pick<FavouritePerson, 'id' | 'name' | 'photo'>,
  on: boolean,
): Promise<Undo> =>
  db.transaction('rw', db.people, async () => {
    const before = await db.people.get(id)
    if (on) {
      const now = new Date()
      await db.people.put({
        ...{ id, name, photo, fetchedAt: now.getTime() },
        favouriteAt: now.toISOString(),
      })
    } else await db.people.delete(id)
    return () => (before ? db.people.put(before) : db.people.delete(id))
  })

export const hideUntil = (title: ListedTitle, day: string) =>
  change(keyOf(title), async () => {
    await remember(title)
    await updateEntry(keyOf(title), { hiddenUntil: day })
  })

/** What was seen leaves the watchlist. Of a show, every episode shown so far is seen. */
export const addViewing = (
  title: ListedTitle,
  date: string | null,
  seasons: { number: number; episodes: number }[] = [],
) => {
  const key = keyOf(title)
  return change(key, async () => {
    await remember(title)
    await db.viewings.add({ id: crypto.randomUUID(), key, date, note: '' })
    await updateEntry(key, { watchlistedAt: undefined })
    // Season 0 holds the specials.
    const regular = seasons.filter(
      ({ number, episodes }) => number > 0 && episodes > 0,
    )
    if (regular.length > 0) {
      await db.episodes.put({
        key,
        seasons: {
          ...(await db.episodes.get(key))?.seasons,
          ...Object.fromEntries(
            regular.map(({ number, episodes }) => [number, upTo(episodes)]),
          ),
        },
        updatedAt: new Date().toISOString(),
      })
    }
  })
}

export const upTo = (count: number) =>
  Array.from({ length: count }, (_, i) => i + 1)

export const updateViewing = (
  { id, key }: Viewing,
  changes: Partial<Pick<Viewing, 'date' | 'note'>>,
) => change(key, () => db.viewings.update(id, changes))

export const removeViewing = ({ id, key }: Viewing) =>
  change(key, () => db.viewings.delete(id))

export const setEpisodesSeen = (
  show: ListedTitle,
  season: number,
  numbers: number[],
  seen: boolean,
) => {
  const key = keyOf(show)
  return change(key, async () => {
    await remember(show)
    const seasons = { ...(await db.episodes.get(key))?.seasons }
    const before = seasons[season] ?? []
    const after = seen
      ? [...new Set([...before, ...numbers])].sort((a, b) => a - b)
      : before.filter((number) => !numbers.includes(number))
    if (after.length > 0) seasons[season] = after
    else delete seasons[season]
    if (Object.keys(seasons).length === 0) await db.episodes.delete(key)
    else {
      await db.episodes.put({
        ...{ key, seasons },
        updatedAt: new Date().toISOString(),
      })
    }
  })
}

export async function createCollection(name: string, first?: ListedTitle) {
  const id = crypto.randomUUID()
  await db.transaction('rw', db.titles, db.collections, async () => {
    if (first) await remember(first)
    await db.collections.add({
      ...{ id, name },
      createdAt: new Date().toISOString(),
      titles: first ? [keyOf(first)] : [],
    })
  })
  return id
}

export const renameCollection = (id: string, name: string) =>
  changeCollection(id, () => ({ name }))

export const setInCollection = async (
  id: string,
  title: ListedTitle,
  on: boolean,
) => {
  const key = keyOf(title)
  if (on) await remember(title)
  return changeCollection(id, ({ titles }) => {
    const others = titles.filter((other) => other !== key)
    return { titles: on ? [...others, key] : others }
  })
}

export const moveInCollection = (id: string, key: Key, by: 1 | -1) =>
  changeCollection(id, ({ titles }) => {
    const from = titles.indexOf(key)
    const to = from + by
    if (from < 0 || to < 0 || to >= titles.length) return {}
    const moved = titles.toSpliced(from, 1)
    return { titles: moved.toSpliced(to, 0, key) }
  })

export const removeCollection = (id: string) => changeCollection(id, () => null)

function changeCollection(
  id: string,
  work: (before: Collection) => Partial<Collection> | null,
): Promise<Undo> {
  return db.transaction('rw', db.collections, async () => {
    const before = await db.collections.get(id)
    if (!before) return async () => {}
    const changes = work(before)
    if (changes) await db.collections.update(id, changes)
    else await db.collections.delete(id)
    return () => db.collections.put(before)
  })
}

// The same for the countries of the world map.
db.version(3)
  .stores({})
  .upgrade((change) =>
    change.table('titles').toCollection().modify({ fetchedAt: 0 }),
  )

db.version(4).stores({ people: 'id' })

/** Services and dates belong to a country, so another one needs them again. */
export const forgetCountry = () =>
  db.titles.toCollection().modify((title) => {
    title.fetchedAt = 0
    delete title.streams
  })

export const deleteLibrary = () =>
  db.transaction('rw', db.tables, () =>
    Promise.all(db.tables.map((table) => table.clear())),
  )
