import 'fake-indexeddb/auto'

import { deflateRawSync } from 'node:zlib'
import { beforeEach, expect, test } from 'vitest'

import {
  addViewing,
  createCollection,
  db,
  deleteLibrary,
  moveInCollection,
  readLibrary,
  removeCollection,
  setEpisodesSeen,
  setFavourite,
  setFollowed,
  setInCollection,
  setRating,
  setWatchlisted,
} from './db'
import { progressOf } from './episodes'
import { parseCsv, readExport } from './letterboxd'
import { type ImportJob, toLibrary } from './letterboxd-import'
import { dropUnused, staleKeys, stalePeople, storeFacts } from './refresh'
import { merge, parseBackup, toBackup } from './transfer'

const film = (id: number, title = `Film ${id}`) => ({
  ...{ kind: 'film' as const, id, title },
  ...{ year: 2020, rating: 7, poster: null },
})
const show = { ...film(1, 'Ferry Street'), kind: 'tv' as const }

beforeEach(() => deleteLibrary())

test('what was seen leaves the watchlist, and undo brings it back', async () => {
  await setWatchlisted(film(1), true)
  const undo = await addViewing(film(1), '2026-12-26')
  let library = await readLibrary()
  expect(library.entries.has('film-1')).toBe(false)
  expect(library.viewings.get('film-1')).toMatchObject([{ date: '2026-12-26' }])

  await undo()
  library = await readLibrary()
  expect(library.entries.get('film-1')?.watchlistedAt).toBeTruthy()
  expect(library.viewings.size).toBe(0)
})

test('films and shows with the same number stay apart', async () => {
  await setRating(film(1), 8)
  await setRating(show, 5)
  await setRating(show, undefined)
  const { entries } = await readLibrary()
  expect([...entries.values()]).toEqual([{ key: 'film-1', rating: 8 }])
})

test('a show seen to the end has all its episodes seen', async () => {
  await addViewing(show, null, [
    { number: 0, episodes: 3 },
    { number: 1, episodes: 2 },
  ])
  await setEpisodesSeen(show, 1, [2], false)
  const { episodes } = await readLibrary()
  expect(episodes.get('tv-1')?.seasons).toEqual({ 1: [1] })
})

test('seeing a show again keeps its specials and skips what has not been shown', async () => {
  await setEpisodesSeen(show, 0, [1], true)
  await addViewing(show, null, [
    { number: 1, episodes: 2 },
    { number: 2, episodes: 0 },
  ])
  const { episodes } = await readLibrary()
  expect(episodes.get('tv-1')?.seasons).toEqual({ 0: [1], 1: [1, 2] })
})

test('copies of titles nobody keeps are dropped, but not during an import', async () => {
  await setWatchlisted(film(1), true)
  await setWatchlisted(film(2), true)
  await setWatchlisted(film(2), false)
  await db.jobs.add({ id: 'letterboxd' } as ImportJob)
  await dropUnused()
  expect(await db.titles.count()).toBe(2)
  await db.jobs.clear()
  await dropUnused()
  expect(await db.titles.toCollection().primaryKeys()).toEqual(['film-1'])
})

test('a copy keeps long notes and collections of the same name', async () => {
  await addViewing(film(1), '2026-01-02')
  await db.viewings.toCollection().modify({ note: 'x'.repeat(12_000) })
  await createCollection('Best', film(1))
  await createCollection('Best', film(2))
  const copy = parseBackup(JSON.stringify(toBackup(await readLibrary())))
  if (!copy) throw new Error('The copy cannot be read')
  await deleteLibrary()
  await merge(copy)
  expect((await readLibrary()).collections).toHaveLength(2)
})

test('favourites and followed people survive a copy, and the copy holds nothing of TMDB', async () => {
  const actor = { id: 7, name: 'Ilse Marlow', photo: '/ilse.jpg' }
  await setFavourite(film(1), true)
  const undo = await setFollowed(actor, true)
  const json = JSON.stringify(toBackup(await readLibrary()))
  expect(json).not.toContain('Ilse')
  await undo()
  expect((await readLibrary()).people).toEqual([])

  await deleteLibrary()
  const copy = parseBackup(json)
  if (!copy) throw new Error('The copy cannot be read')
  expect(await merge(copy)).toMatchObject({ favourites: 1, followed: 1 })
  expect(await merge(copy)).toMatchObject({ favourites: 0, followed: 0 })
  const library = await readLibrary()
  expect(library.entries.get('film-1')?.favouriteAt).toBeTruthy()
  // The name is asked for again.
  expect(stalePeople(library, 'en', Date.now())).toMatchObject([{ id: 7 }])
  await db.people.update(7, { fetchedAt: Date.now(), locale: 'en' })
  const fresh = await readLibrary()
  expect(stalePeople(fresh, 'en', Date.now())).toEqual([])
  expect(stalePeople(fresh, 'sk', Date.now())).toHaveLength(1)
})

test('reads a copy from before people could be followed', () => {
  const old = {
    ...{ app: 'movienight', version: 1 },
    exportedAt: '2026-12-27T10:00:00.000Z',
    ...{ entries: [], viewings: [], episodes: [], collections: [] },
  }
  expect(parseBackup(JSON.stringify(old))?.people).toEqual([])
})

test('a collection keeps its order', async () => {
  const id = await createCollection('Rainy days', film(1))
  await setInCollection(id, film(2), true)
  await setInCollection(id, film(3), true)
  await moveInCollection(id, 'film-3', -1)
  await moveInCollection(id, 'film-1', -1)
  expect((await readLibrary()).collections[0].titles).toEqual([
    'film-1',
    'film-3',
    'film-2',
  ])
  const undo = await removeCollection(id)
  expect((await readLibrary()).collections).toEqual([])
  await undo()
  expect((await readLibrary()).collections[0].titles).toHaveLength(3)
})

test('goes on after the furthest episode seen, up to the last one shown', () => {
  const shape = {
    seasons: [
      { number: 1, episodes: 2 },
      { number: 2, episodes: 8 },
    ],
    lastAired: { season: 2, number: 1 },
  }
  const seen = (seasons: Record<number, number[]>) =>
    progressOf(shape, { key: 'tv-1', seasons, updatedAt: '' })
  expect(seen({ 1: [2] })).toEqual({
    aired: 3,
    seen: 1,
    next: { season: 2, number: 1 },
  })
  expect(seen({ 1: [1, 2], 2: [1] }).next).toBeNull()
})

test('a copy can be read again without duplicates', async () => {
  await addViewing(film(1), '2026-01-02')
  await setRating(film(1), 9)
  await setWatchlisted(film(2), true)
  await setEpisodesSeen(show, 1, [1, 2], true)
  await createCollection('Rainy days', film(3))
  const copy = parseBackup(JSON.stringify(toBackup(await readLibrary())))
  if (!copy) throw new Error('The copy cannot be read')

  const nothing = {
    watchlist: 0,
    viewings: 0,
    ratings: 0,
    favourites: 0,
    followed: 0,
  }
  expect(await merge(copy)).toEqual({ ...nothing, collections: 0, episodes: 0 })

  await deleteLibrary()
  await setRating(film(1), 4)
  expect(await merge(copy)).toEqual({
    ...{ watchlist: 1, viewings: 1, ratings: 0 },
    ...{ collections: 1, episodes: 2, favourites: 0, followed: 0 },
  })
  // What is already there wins.
  expect((await readLibrary()).entries.get('film-1')?.rating).toBe(4)
})

test.each(['', '{}', '{"app":"movienight","version":2}'])(
  'refuses %j as a copy',
  (json) => {
    expect(parseBackup(json)).toBeNull()
  },
)

test('renews old copies of TMDB data', async () => {
  const day = 24 * 60 * 60 * 1000
  await setWatchlisted(film(1), true)
  await setWatchlisted(film(2), true)
  const facts = {
    ...{
      runtime: 100,
      genres: [],
      countries: [],
      makers: [],
      cast: [],
      streams: [],
    },
    date: '2020-01-01',
  }
  await storeFacts(['film-1'], [{ ...film(1), ...facts }], 'en')
  const library = await readLibrary()
  const now = Date.now()
  expect(staleKeys(library, 'en', now)).toEqual(['film-2'])
  expect(staleKeys(library, 'sk', now)).toHaveLength(2)
  expect(staleKeys(library, 'en', now + 151 * day)).toHaveLength(2)
  // Gone at TMDB, but not from the user's list.
  await storeFacts(['film-1'], [null], 'en')
  expect((await db.titles.get('film-1'))?.title).toBe('Film 1')
})

test('reads quoted CSV fields', () => {
  expect(parseCsv('\uFEFFa,b\r\n"1, ""x""\n2",\n\n3,4')).toEqual([
    ['a', 'b'],
    ['1, "x"\n2', ''],
    ['3', '4'],
  ])
})

test('imports a Letterboxd export', async () => {
  const data = await readExport(
    zip({
      'watchlist.csv':
        'Date,Name,Year,Letterboxd URI\n2024-05-01,Low Tide,2021,x\n2024-05-02,Glasshouse,2022,x\n',
      'watched.csv':
        'Date,Name,Year,Letterboxd URI\n2024-01-01,Glasshouse,2022,x\n2024-01-01,Tin Orchestra,2017,x\n',
      'diary.csv':
        'Date,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date\n2024-01-03,Glasshouse,2022,x,4.5,,,2024-01-02\n',
      'reviews.csv':
        'Date,Name,Year,Letterboxd URI,Rating,Rewatch,Review,Tags,Watched Date\n2024-01-03,Glasshouse,2022,x,4.5,,"Good, <i>really</i>",,2024-01-02\n2024-01-03,Tin Orchestra,2017,x,,,Loud,,\n',
      'ratings.csv':
        'Date,Name,Year,Letterboxd URI,Rating\n2024-01-03,Glasshouse,2022,x,4.5\n',
      'lists/rainy-days.csv':
        'Letterboxd list export v7\nDate,Name,Tags,URL,Description\n2024-01-01,Rainy days,,x,\n\nPosition,Name,Year,URL,Description\n1,Tin Orchestra,2017,x,\n2,Unknown,1999,x,\n',
      'deleted/diary.csv': 'Name\nGone\n',
    }),
  )
  const job: ImportJob = {
    ...{ id: 'letterboxd', data, films: [], doubtful: {} },
    chosen: {
      'Low Tide (2021)': 'film-1',
      'Glasshouse (2022)': 'film-2',
      'Tin Orchestra (2017)': 'film-3',
    },
  }
  expect(toLibrary(job)).toMatchObject({
    entries: [
      // Seen already, so not on the watchlist any more.
      { key: 'film-2', rating: 9 },
      { key: 'film-1', watchlistedAt: '2024-05-01T00:00:00.000Z' },
    ],
    viewings: [
      { key: 'film-2', date: '2024-01-02', note: 'Good, really' },
      { key: 'film-3', date: null, note: 'Loud' },
    ],
    collections: [{ name: 'Rainy days', titles: ['film-3'] }],
  })
  await merge(toLibrary(job))
  expect(await merge(toLibrary(job))).toMatchObject({
    ...{ watchlist: 0, viewings: 0, ratings: 0, collections: 0 },
  })
})

test('refuses a file that is no archive', async () => {
  await expect(readExport(new ArrayBuffer(40))).rejects.toThrow()
})

/** A small ZIP archive, compressed as real ones are. */
function zip(files: Record<string, string>): ArrayBuffer {
  const parts: Buffer[] = []
  const directory: Buffer[] = []
  let offset = 0
  for (const [name, content] of Object.entries(files)) {
    const data = deflateRawSync(content)
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(name.length, 26)
    const entry = Buffer.alloc(46)
    entry.writeUInt32LE(0x02014b50, 0)
    entry.writeUInt16LE(8, 10)
    entry.writeUInt32LE(data.length, 20)
    entry.writeUInt32LE(content.length, 24)
    entry.writeUInt16LE(name.length, 28)
    entry.writeUInt32LE(offset, 42)
    directory.push(entry, Buffer.from(name))
    parts.push(local, Buffer.from(name), data)
    offset += 30 + name.length + data.length
  }
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(Object.keys(files).length, 10)
  end.writeUInt32LE(offset, 16)
  return new Uint8Array(Buffer.concat([...parts, ...directory, end])).buffer
}
