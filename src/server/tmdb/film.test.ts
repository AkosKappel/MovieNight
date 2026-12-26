import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { fetchFilm, fetchTrending } from './film'

// Invented film: no TMDB data is committed.
const service = (id: number, priority: number) => ({
  provider_id: id,
  provider_name: `Service ${id}`,
  logo_path: null,
  display_priority: priority,
})
const lighthouse = {
  id: 1,
  title: 'The Lighthouse Timetable',
  tagline: '',
  overview: 'A station keeper follows the last train.',
  release_date: '2019-03-08',
  runtime: 108,
  poster_path: '/poster.jpg',
  backdrop_path: null,
  vote_average: 7.6,
  vote_count: 120,
  genres: [{ id: 9648, name: 'Mystery' }],
  belongs_to_collection: null,
  credits: {
    cast: Array.from({ length: 25 }, (_, i) => ({
      id: 100 + i,
      name: `Performer ${24 - i}`,
      character: '',
      profile_path: null,
      order: 24 - i,
    })),
    crew: [
      { id: 7, name: 'Tomas Reyk', job: 'Writer' },
      { id: 6, name: 'Ines Halvorsen', job: 'Writer' },
      { id: 5, name: 'Emil Okafor', job: 'Gaffer' },
      { id: 6, name: 'Ines Halvorsen', job: 'Director' },
    ],
  },
  videos: {
    results: [
      { key: 'clip', site: 'YouTube', type: 'Clip', official: true },
      { key: 'fan', site: 'YouTube', type: 'Trailer', official: false },
      { key: 'elsewhere', site: 'Vimeo', type: 'Trailer', official: true },
      { key: 'official', site: 'YouTube', type: 'Trailer', official: true },
    ],
  },
  release_dates: {
    results: [
      {
        iso_3166_1: 'SK',
        release_dates: [{ certification: '' }, { certification: '12' }],
      },
    ],
  },
  'watch/providers': {
    results: {
      SK: {
        link: 'https://example.com/watch',
        flatrate: [service(2, 9), service(1, 3)],
        ads: [service(2, 9)],
      },
    },
  },
  recommendations: { results: [] },
}

const fetchMock = vi.fn<typeof fetch>()
const answer = (body: unknown, init?: ResponseInit) => () =>
  Promise.resolve(Response.json(body, init))

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('fetch', fetchMock.mockReset())
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

test('turns the TMDB answer into our own film', async () => {
  fetchMock.mockImplementation(answer(lighthouse))
  const film = await fetchFilm(1, 'SK', 'secret')

  expect(film).toMatchObject({
    title: 'The Lighthouse Timetable',
    tagline: null,
    poster: 'https://image.tmdb.org/t/p/{size}/poster.jpg',
    backdrop: null,
    year: 2019,
    certification: '12',
    trailerKey: 'official',
    availability: {
      stream: [{ id: 1 }, { id: 2 }],
      rent: [],
      buy: [],
    },
  })
  expect(film.availability?.stream).toHaveLength(2)
  expect(film.cast).toHaveLength(20)
  expect(film.cast[0]).toMatchObject({ name: 'Performer 0', character: null })
  expect(film.crew).toEqual([
    { id: 6, name: 'Ines Halvorsen', jobs: ['Director', 'Writer'] },
    { id: 7, name: 'Tomas Reyk', jobs: ['Writer'] },
  ])

  const [url, init] = fetchMock.mock.calls[0]
  expect(String(url)).toMatch(/^https:\/\/api\.themoviedb\.org\/3\/movie\/1\?/)
  expect(String(url)).not.toContain('secret')
  expect(init?.headers).toMatchObject({ Authorization: 'Bearer secret' })
})

test('marks missing facts as unknown', async () => {
  fetchMock.mockImplementation(
    answer({
      ...lighthouse,
      release_date: '',
      runtime: 0,
      vote_count: 0,
      vote_average: 0,
      videos: { results: [] },
    }),
  )
  expect(await fetchFilm(1, 'AT', 'secret')).toMatchObject({
    year: null,
    runtime: null,
    rating: null,
    certification: null,
    trailerKey: null,
    availability: null,
  })
})

test('lists trending films', async () => {
  fetchMock.mockImplementation(answer({ results: [lighthouse] }))
  expect(await fetchTrending('secret')).toEqual([
    {
      id: 1,
      title: 'The Lighthouse Timetable',
      overview: 'A station keeper follows the last train.',
      year: 2019,
      rating: 7.6,
      poster: 'https://image.tmdb.org/t/p/{size}/poster.jpg',
    },
  ])
})

test('waits and retries once when TMDB limits us', async () => {
  fetchMock
    .mockImplementationOnce(answer({}, { status: 429 }))
    .mockImplementationOnce(answer(lighthouse))
  const film = fetchFilm(1, 'SK', 'secret')
  await vi.runAllTimersAsync()
  expect((await film).id).toBe(1)
  expect(fetchMock).toHaveBeenCalledTimes(2)
})

test.each([
  ['not_found', answer({}, { status: 404 })],
  ['rate_limited', answer({}, { status: 429 })],
  ['upstream', answer({}, { status: 500 })],
  ['upstream', answer({ id: 1 })],
  ['upstream', () => Promise.reject(new TypeError('network'))],
])('reports %s', async (code, reply) => {
  fetchMock.mockImplementation(reply)
  const result = expect(fetchFilm(1, 'SK', 'secret')).rejects.toMatchObject({
    code,
  })
  await vi.runAllTimersAsync()
  await result
})
