import { z } from 'zod'

import { db, type readLibrary } from './db'
import type { Entry, Key, Viewing } from './types'

const key = z.templateLiteral([
  z.enum(['film', 'tv']),
  '-',
  z.number().int().positive(),
]) as unknown as z.ZodType<Key>
const date = z.iso.date()
const time = z.iso.datetime()
const text = z.string().max(10_000)
const episodeNumber = z.number().int().min(0).max(10_000)

const backup = z.object({
  app: z.literal('movienight'),
  version: z.literal(1),
  exportedAt: time,
  entries: z.array(
    z.object({
      key,
      watchlistedAt: time.optional(),
      rating: z.number().int().min(1).max(10).optional(),
      favouriteAt: time.optional(),
      hiddenUntil: date.optional(),
    }),
  ),
  viewings: z.array(
    z.object({ id: z.uuid(), key, date: date.nullable(), note: z.string() }),
  ),
  episodes: z.array(
    z.object({
      key,
      seasons: z.record(
        z.string().regex(/^\d+$/).transform(Number),
        z.array(episodeNumber),
      ),
      updatedAt: time,
    }),
  ),
  collections: z.array(
    z.object({
      id: z.uuid(),
      name: text,
      createdAt: time,
      titles: z.array(key),
    }),
  ),
  // Copies from before people could be followed have none.
  people: z
    .array(z.object({ id: z.number().int().positive(), followedAt: time }))
    .default([]),
})
export type Backup = z.output<typeof backup>

/** What belongs to the user. TMDB's data stays out; it is fetched again when needed. */
export const toBackup = (
  library: Awaited<ReturnType<typeof readLibrary>>,
): Backup => ({
  app: 'movienight',
  version: 1,
  exportedAt: new Date().toISOString(),
  entries: [...library.entries.values()],
  viewings: [...library.viewings.values()].flat(),
  episodes: [...library.episodes.values()],
  collections: library.collections,
  people: library.people.map(({ id, followedAt }) => ({ id, followedAt })),
})

/** Null for a file that is not ours. */
export function parseBackup(json: string): Backup | null {
  try {
    return backup.parse(JSON.parse(json))
  } catch {
    return null
  }
}

export interface Added {
  watchlist: number
  viewings: number
  ratings: number
  favourites: number
  followed: number
  collections: number
  episodes: number
}

/** Adds what is missing and never overwrites what is already there. */
export function merge(
  data: Omit<Backup, 'app' | 'version' | 'exportedAt'>,
): Promise<Added> {
  const { entries, viewings, episodes, collections, people } = db
  return db.transaction(
    'rw',
    [entries, viewings, episodes, collections, people],
    async () => {
      const added: Added = {
        ...{ watchlist: 0, viewings: 0, ratings: 0, collections: 0 },
        ...{ episodes: 0, favourites: 0, followed: 0 },
      }

      const known = new Map((await entries.toArray()).map((e) => [e.key, e]))
      const merged = data.entries.map((entry): Entry => {
        const mine = known.get(entry.key)
        if (entry.watchlistedAt && !mine?.watchlistedAt) added.watchlist++
        if (entry.rating && !mine?.rating) added.ratings++
        if (entry.favouriteAt && !mine?.favouriteAt) added.favourites++
        return { ...entry, ...mine }
      })
      await entries.bulkPut(merged)

      const seen = await viewings.toArray()
      const ids = new Set(seen.map(({ id }) => id))
      const place = (viewing: Viewing) => `${viewing.key} ${viewing.date}`
      const places = new Set(seen.map(place))
      const keys = new Set(seen.map((viewing) => viewing.key))
      const missing = data.viewings.filter(
        (viewing) =>
          !ids.has(viewing.id) &&
          !places.has(place(viewing)) &&
          // "Seen, day unknown" says nothing new about a title with a viewing.
          (viewing.date !== null || !keys.has(viewing.key)),
      )
      await viewings.bulkPut(missing)
      added.viewings = missing.length

      for (const show of data.episodes) {
        const mine = await episodes.get(show.key)
        const seasons = { ...mine?.seasons }
        for (const [season, numbers] of Object.entries(show.seasons)) {
          const before = seasons[Number(season)] ?? []
          const after = [...new Set([...before, ...numbers])]
          added.episodes += after.length - before.length
          seasons[Number(season)] = after.sort((a, b) => a - b)
        }
        await episodes.put({
          ...{ key: show.key, seasons },
          updatedAt: mine?.updatedAt ?? show.updatedAt,
        })
      }

      // Lists from Letterboxd have no numbers of their own, so they are known by name. Two
      // collections of one file may share a name and stay two.
      const inFile = new Set(data.collections.map(({ id }) => id))
      const others = (await collections.toArray()).filter(
        ({ id }) => !inFile.has(id),
      )
      for (const collection of data.collections) {
        const mine =
          (await collections.get(collection.id)) ??
          others.find(({ name }) => name === collection.name)
        if (!mine) added.collections++
        await collections.put({
          ...(mine ?? collection),
          titles: [...new Set([...(mine?.titles ?? []), ...collection.titles])],
        })
      }

      for (const person of data.people) {
        if (await people.get(person.id)) continue
        added.followed++
        await people.add({
          ...person,
          ...{ name: '', photo: null, films: [], fetchedAt: 0 },
        })
      }
      return added
    },
  )
}
