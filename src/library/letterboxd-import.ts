import { matchFilms } from '@/server/titles.functions'
import type { ListedTitle } from '@/server/tmdb/shared'
import { db } from './db'
import {
  filmName,
  type LetterboxdExport,
  type LetterboxdFilm,
  readExport,
} from './letterboxd'
import { type Added, merge } from './transfer'
import { type Key, keyOf } from './types'

/** Kept in the database, so an import goes on after the page is closed. */
export interface ImportJob {
  id: 'letterboxd'
  data: LetterboxdExport
  films: LetterboxdFilm[]
  /** By name: the film chosen, or null when it is left out. */
  chosen: Record<string, Key | null>
  /** By name: films to choose from where the match is in doubt. */
  doubtful: Record<string, ListedTitle[]>
}

const FILMS_PER_REQUEST = 10
/** When the server asks for a pause. */
const WAIT_MS = 10_000
const ID = 'letterboxd'

export const readJob = () => db.jobs.get(ID)
export const cancelImport = () => db.jobs.delete(ID)

export async function startImport(file: File) {
  const data = await readExport(await file.arrayBuffer())
  const all = [
    ...data.watchlist,
    ...data.viewings,
    ...data.ratings,
    ...data.lists.flatMap(({ films }) => films),
  ].map(({ name, year }) => ({ name, year }))
  await db.jobs.put({
    ...{ id: ID, data, chosen: {}, doubtful: {} },
    films: [...new Map(all.map((film) => [filmName(film), film])).values()],
  })
}

export const unmatched = ({ films, chosen, doubtful }: ImportJob) =>
  films.filter((film) => {
    const name = filmName(film)
    return !(name in chosen) && !(name in doubtful)
  })

/** Looks up the next few films. False when there are none left. */
export async function matchNext() {
  const job = await readJob()
  const films = job ? unmatched(job).slice(0, FILMS_PER_REQUEST) : []
  if (!job || films.length === 0) return false
  const answers = await matchFilms({ data: films })
  if (!answers) {
    await new Promise((resolve) => setTimeout(resolve, WAIT_MS))
    return true
  }
  await db.transaction('rw', db.jobs, db.titles, async () => {
    for (const [i, film] of films.entries()) {
      const { sure, candidates } = answers[i]
      if (sure) {
        const key = keyOf(sure)
        job.chosen[filmName(film)] = key
        if (!(await db.titles.get(key))) {
          await db.titles.add({ ...sure, key, fetchedAt: 0 })
        }
      } else job.doubtful[filmName(film)] = candidates
    }
    // Unless it was cancelled meanwhile.
    await db.jobs.update(ID, { chosen: job.chosen, doubtful: job.doubtful })
  })
  return true
}

/** Settles a film in doubt; null leaves it out. */
export const choose = (name: string, title: ListedTitle | null) =>
  db.transaction('rw', db.jobs, db.titles, async () => {
    const job = await readJob()
    if (!job) return
    if (title && !(await db.titles.get(keyOf(title)))) {
      await db.titles.add({ ...title, key: keyOf(title), fetchedAt: 0 })
    }
    await db.jobs.update(ID, {
      chosen: { ...job.chosen, [name]: title && keyOf(title) },
    })
  })

/** Writes everything that has a film into the library. Films still in doubt are left out. */
export async function finishImport(): Promise<Added | null> {
  const job = await readJob()
  if (!job) return null
  const added = await merge(toLibrary(job))
  await cancelImport()
  return added
}

export function toLibrary({ data, chosen }: ImportJob) {
  const now = new Date().toISOString()
  const keyed = <T extends LetterboxdFilm>(films: T[]) =>
    films.flatMap((film) => {
      const key = chosen[filmName(film)]
      return key ? { ...film, key } : []
    })
  const seen = new Set(keyed(data.viewings).map(({ key }) => key))
  const entries = new Map<
    Key,
    { key: Key; watchlistedAt?: string; rating?: number }
  >()
  for (const { key, rating } of keyed(data.ratings)) {
    entries.set(key, { key, rating })
  }
  for (const { key, date } of keyed(data.watchlist)) {
    if (seen.has(key)) continue
    entries.set(key, {
      ...entries.get(key),
      key,
      watchlistedAt: `${date}T00:00:00.000Z`,
    })
  }
  return {
    entries: [...entries.values()],
    viewings: keyed(data.viewings).map(({ key, date, note }) => ({
      ...{ key, date, note },
      id: crypto.randomUUID(),
    })),
    episodes: [],
    people: [],
    collections: data.lists.map(({ name, films }) => ({
      ...{ id: crypto.randomUUID(), name, createdAt: now },
      titles: [...new Set(keyed(films).map(({ key }) => key))],
    })),
  }
}
