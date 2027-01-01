import { getFacts, getFollowed } from '@/server/titles.functions'
import type { Facts } from '@/server/tmdb/facts'
import { db, readLibrary } from './db'
import { datedStreams } from './streams'
import { type Key, type Library, refOf, type StoredTitle } from './types'

const DAY = 24 * 60 * 60 * 1000
/** TMDB allows copies for 6 months. They are renewed a month before. */
const RENEW_AFTER = 150 * DAY
const DELETE_AFTER = 180 * DAY
/** Release dates, new episodes, and where the watchlist can be streamed change often. */
const RENEW_CURRENT_AFTER = 3 * DAY
export const FACTS_PER_REQUEST = 10
/** The server counts requests per minute. */
const WAIT_MS = 20_000
const wait = () => new Promise((resolve) => setTimeout(resolve, WAIT_MS))

export function usedKeys(library: Library) {
  return new Set([
    ...library.entries.keys(),
    ...library.viewings.keys(),
    ...library.episodes.keys(),
    ...library.collections.flatMap(({ titles }) => titles),
  ])
}

const isCurrent = (title: StoredTitle, today: string) =>
  title.kind === 'tv'
    ? title.inProduction
    : !title.date || title.date.slice(0, 10) >= today

/** Titles whose facts are missing, old or in another language. */
export function staleKeys(library: Library, locale: string, now: number) {
  const today = new Date(now).toISOString().slice(0, 10)
  return [...usedKeys(library)].filter((key) => {
    const title = library.titles.get(key)
    if (!title || title.locale !== locale) return true
    const age = now - title.fetchedAt
    return (
      age > RENEW_AFTER ||
      (age > RENEW_CURRENT_AFTER &&
        (isCurrent(title, today) ||
          Boolean(library.entries.get(key)?.watchlistedAt)))
    )
  })
}

/** Followed people whose films are missing, old or in another language. */
export const stalePeople = ({ people }: Library, locale: string, now: number) =>
  people.filter(
    (person) =>
      person.locale !== locale || now - person.fetchedAt > RENEW_CURRENT_AFTER,
  )

/** Titles and people TMDB could not answer for. They are left alone until the next visit. */
const failed = new Set<Key | number>()

/** Remembers what failed. When that is everything, TMDB itself is out of reach. */
function noteFailures(asked: (Key | number)[], answers: unknown[]) {
  const without = asked.filter((_, i) => answers[i] === 'failed')
  for (const one of without) failed.add(one)
  if (without.length > 1 && without.length === asked.length) {
    throw new Error('TMDB does not answer')
  }
}

async function refreshPeople(locale: string) {
  while (true) {
    const stale = stalePeople(await readLibrary(), locale, Date.now()).filter(
      ({ id }) => !failed.has(id),
    )
    if (stale.length === 0) return
    const ids = stale.slice(0, FACTS_PER_REQUEST).map(({ id }) => id)
    const answers = await getFollowed({ data: ids })
    if (!answers) {
      await wait()
      continue
    }
    noteFailures(ids, answers)
    const fetchedAt = Date.now()
    await db.transaction('rw', db.people, async () => {
      for (const [i, id] of ids.entries()) {
        const answer = answers[i]
        if (answer === 'failed') continue
        // Someone TMDB no longer has keeps the name that is known.
        const known = (await db.people.get(id))?.name || '?'
        await db.people.update(id, {
          ...(answer ?? { name: known, photo: null, films: [] }),
          ...{ fetchedAt, locale },
        })
      }
    })
  }
}

/**
 * TMDB's data is kept only for what the user keeps. Once per visit, when nothing waits to
 * be undone; a running import still needs its films.
 */
export const dropUnused = () =>
  db.transaction('rw', db.tables, async () => {
    if ((await db.jobs.count()) > 0) return
    const used = usedKeys(await readLibrary())
    await db.titles.filter(({ key }) => !used.has(key)).delete()
  })
let swept = false

let running = false
/** After a failure nothing is asked until the app is opened again or is back online. */
let paused = false
if (typeof addEventListener === 'function') {
  addEventListener('online', () => {
    paused = false
    failed.clear()
  })
}

/** Brings the copies of TMDB's data up to date, a few at a time. */
export async function refresh(locale: string) {
  if (running || paused) return
  running = true
  try {
    if (!swept) await dropUnused()
    swept = true
    while (true) {
      const stale = staleKeys(await readLibrary(), locale, Date.now()).filter(
        (key) => !failed.has(key),
      )
      if (stale.length === 0) break
      const keys = stale.slice(0, FACTS_PER_REQUEST)
      const answers = await getFacts({ data: keys.map(refOf) })
      if (!answers) {
        await wait()
        continue
      }
      noteFailures(keys, answers)
      await storeFacts(keys, answers, locale)
    }
    await refreshPeople(locale)
    await dropExpired()
  } catch {
    paused = true
    await dropExpired()
  } finally {
    running = false
  }
}

/** Copies that could not be renewed in time. */
async function dropExpired() {
  const isExpired = ({ fetchedAt }: { fetchedAt: number }) =>
    fetchedAt > 0 && Date.now() - fetchedAt > DELETE_AFTER
  await db.titles.filter(isExpired).delete()
  await db.people
    .filter(isExpired)
    .modify({ name: '', photo: null, films: [], fetchedAt: 0 })
}

/**
 * `null` stands for a title TMDB no longer has; what is known of it stays for the display. One
 * that failed stays as it was.
 */
export async function storeFacts(
  keys: Key[],
  answers: (Facts | null | 'failed')[],
  locale: string,
) {
  const fetchedAt = Date.now()
  const today = new Date(fetchedAt).toISOString().slice(0, 10)
  await db.transaction('rw', db.titles, async () => {
    for (const [i, key] of keys.entries()) {
      const facts = answers[i]
      if (facts === 'failed') continue
      const known = await db.titles.get(key)
      if (facts) {
        const streams = datedStreams(known?.streams, facts.streams, today)
        await db.titles.put({ ...facts, key, locale, fetchedAt, streams })
      } else {
        const gone = { title: '?', year: null, rating: null, poster: null }
        await db.titles.put({
          ...(known ?? { ...refOf(key), ...gone }),
          ...{ key, locale, fetchedAt },
          title: known?.title ?? '?',
        })
      }
    }
  })
}
