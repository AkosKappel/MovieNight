import 'fake-indexeddb/auto'

import { beforeEach, expect, test, vi } from 'vitest'

import { getFacts, getFollowed } from '@/server/titles.functions'
import { db, deleteLibrary, setFollowed, setWatchlisted } from './db'
import { refresh } from './refresh'

vi.mock('@/server/titles.functions', () => ({
  getFacts: vi.fn(),
  getFollowed: vi.fn(),
}))

const film = (id: number) => ({
  ...{ kind: 'film' as const, id, title: `Film ${id}` },
  ...{ year: 2020, rating: 7, poster: null },
})
const facts = (id: number) => ({
  ...{ ...film(id), runtime: 100, genres: [], countries: [], makers: [] },
  ...{ cast: [], streams: [], date: '2020-01-01' },
})

beforeEach(() => deleteLibrary())

test('a title and a person that fail do not hold up the others', async () => {
  for (let id = 1; id <= 11; id++) await setWatchlisted(film(id), true)
  await setFollowed({ id: 1, name: 'Ana', photo: null }, true)
  await setFollowed({ id: 2, name: 'Ben', photo: null }, true)
  vi.mocked(getFacts).mockImplementation(async ({ data }) =>
    data.map(({ id }) => (id === 1 ? 'failed' : facts(id))),
  )
  vi.mocked(getFollowed).mockImplementation(async ({ data }) =>
    data.map((id) =>
      id === 1 ? 'failed' : { name: 'Benjamin', photo: null, films: [] },
    ),
  )

  await refresh('en')
  const fetched = await db.titles.filter(({ fetchedAt }) => fetchedAt > 0)
  expect(await fetched.count()).toBe(10)
  expect((await db.titles.get('film-1'))?.title).toBe('Film 1')
  expect((await db.people.get(1))?.name).toBe('Ana')
  expect((await db.people.get(2))?.name).toBe('Benjamin')
  expect(getFacts).toHaveBeenCalledTimes(2)

  // Not asked again on this visit.
  await refresh('en')
  expect(getFacts).toHaveBeenCalledTimes(2)
})

test('nothing more is asked when every answer fails', async () => {
  vi.mocked(getFacts).mockClear()
  vi.mocked(getFacts).mockImplementation(async ({ data }) =>
    data.map(() => 'failed' as const),
  )
  for (let id = 21; id <= 35; id++) await setWatchlisted(film(id), true)
  await refresh('en')
  expect(getFacts).toHaveBeenCalledTimes(1)
})
