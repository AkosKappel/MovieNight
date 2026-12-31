import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { fetchCredits } from './extras'
import { matchFilm } from './facts'
import { fetchCollection, fetchFilm } from './film'
import { fetchSearch, fetchTitles, fetchTrending } from './lists'
import { fetchFollowed, fetchPerson } from './person'
import { fetchSeason, fetchShow } from './show'

const session = { token: 'secret', locale: 'en' } as const

// Invented film: no TMDB data is committed.
const service = (id: number, priority: number) => ({
  provider_id: id,
  provider_name: `Service ${id}`,
  logo_path: null,
  display_priority: priority,
})
const details = {
  original_language: 'en',
  production_companies: [{ id: 5, name: 'Coastline Pictures' }],
  external_ids: { imdb_id: 'tt0000001' },
  homepage: 'javascript:alert(1)',
}
const lighthouse = {
  ...details,
  original_title: 'The Lighthouse Timetable',
  budget: 0,
  revenue: 31_500_000,
  keywords: { keywords: [{ id: 1, name: 'night train' }] },
  id: 1,
  title: 'The Lighthouse Timetable',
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
      { id: 7, name: 'Tomas Reyk', job: 'Writer', department: 'Writing' },
      { id: 6, name: 'Ines Halvorsen', job: 'Writer', department: 'Writing' },
      { id: 5, name: 'Emil Okafor', job: 'Gaffer', department: 'Lighting' },
      {
        id: 6,
        name: 'Ines Halvorsen',
        job: 'Director',
        department: 'Directing',
      },
    ],
  },
  videos: {
    results: [
      {
        key: 'clip',
        name: 'clip',
        site: 'YouTube',
        type: 'Clip',
        official: true,
      },
      {
        key: 'fan',
        name: 'fan',
        site: 'YouTube',
        type: 'Trailer',
        official: false,
      },
      {
        key: 'elsewhere',
        name: 'elsewhere',
        site: 'Vimeo',
        type: 'Trailer',
        official: true,
      },
      {
        key: 'official',
        name: 'official',
        site: 'YouTube',
        type: 'Trailer',
        official: true,
      },
    ],
  },
  release_dates: {
    results: [
      {
        iso_3166_1: 'SK',
        release_dates: [
          { certification: '', type: 4, release_date: '2020-01-05T00:00:00Z' },
          {
            certification: '12',
            type: 3,
            release_date: '2019-05-02T00:00:00Z',
          },
          { certification: '', type: 2, release_date: '2019-04-30T00:00:00Z' },
          { certification: '', type: 1, release_date: '2019-02-01T00:00:00Z' },
        ],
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
  const film = await fetchFilm(1, 'SK', session)

  expect(film).toMatchObject({
    title: 'The Lighthouse Timetable',
    poster: 'https://image.tmdb.org/t/p/{size}/poster.jpg',
    backdrop: null,
    year: 2019,
    certification: '12',
    budget: null,
    revenue: 31_500_000,
    releases: [
      { type: 'cinema', date: '2019-04-30' },
      { type: 'digital', date: '2020-01-05' },
    ],
    details: {
      originalTitle: null,
      studios: [{ id: 5, name: 'Coastline Pictures', logo: null }],
      links: [{ name: 'IMDb', url: 'https://www.imdb.com/title/tt0000001' }],
    },
    trailerKey: 'official',
    availability: {
      stream: [{ id: 1 }, { id: 2 }],
      rent: [],
      buy: [],
    },
  })
  expect(film.availability?.stream).toHaveLength(2)
  expect(film.cast).toHaveLength(20)
  expect(film.cast[0]).toMatchObject({ name: 'Performer 0', role: null })
  expect(film.directors).toEqual(['Ines Halvorsen'])
  expect(film.crew).toEqual([
    { id: 6, name: 'Ines Halvorsen', role: 'Director, Writer', photo: null },
    { id: 7, name: 'Tomas Reyk', role: 'Writer', photo: null },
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
  expect(await fetchFilm(1, 'AT', session)).toMatchObject({
    year: null,
    runtime: null,
    rating: null,
    certification: null,
    trailerKey: null,
    availability: null,
  })
})

test('lists trending titles without people', async () => {
  fetchMock.mockImplementation(
    answer({
      results: [
        { ...lighthouse, media_type: 'movie' },
        { id: 2, media_type: 'person', name: 'Ilse Marlow' },
        {
          id: 1,
          media_type: 'tv',
          name: 'Ferry Street',
          first_air_date: '2021-01-01',
        },
      ],
    }),
  )
  expect(await fetchTrending(session)).toEqual([
    {
      kind: 'film',
      id: 1,
      title: 'The Lighthouse Timetable',
      overview: 'A station keeper follows the last train.',
      year: 2019,
      rating: 7.6,
      poster: 'https://image.tmdb.org/t/p/{size}/poster.jpg',
    },
    {
      kind: 'tv',
      id: 1,
      title: 'Ferry Street',
      overview: null,
      year: 2021,
      rating: null,
      poster: null,
    },
  ])
})

test('asks for one page of a list and knows whether another follows', async () => {
  fetchMock.mockImplementation(
    answer({
      results: [{ id: 1, title: 'Film 1' }],
      total_pages: 3,
      total_results: 50,
    }),
  )
  const list = await fetchTitles('film', {}, 'SK', session, 2)
  const asked = new URL(String(fetchMock.mock.lastCall?.[0]))
  expect(asked.searchParams.get('page')).toBe('2')
  expect(list).toMatchObject({ total: 50, hasMore: true })
  expect((await fetchTitles('film', {}, 'SK', session, 3)).hasMore).toBe(false)
})

test('separates titles from people in a search', async () => {
  fetchMock.mockImplementation(
    answer({
      results: [
        { id: 1, media_type: 'tv', name: 'Ferry Street' },
        { id: 2, media_type: 'person', name: 'Ilse Marlow' },
        { id: 3, media_type: 'collection', name: 'Something new' },
      ],
      total_pages: 1,
    }),
  )
  expect(await fetchSearch({ q: 'e' }, 1, session)).toMatchObject({
    titles: [{ kind: 'tv', title: 'Ferry Street' }],
    people: [{ id: 2, name: 'Ilse Marlow' }],
  })
})

test('groups the crew by department, directing first', async () => {
  fetchMock.mockImplementation(answer(lighthouse))
  const { cast, crew } = await fetchCredits('film', 1, session)
  expect(cast).toHaveLength(25)
  expect(crew.map((group) => group.name)).toEqual([
    'Directing',
    'Writing',
    'Lighting',
  ])
})

test('orders a film series by release', async () => {
  fetchMock.mockImplementation(
    answer({
      id: 1,
      name: 'Coast Line',
      parts: [
        { id: 3, title: 'Announced', release_date: '' },
        { id: 2, title: 'Second', release_date: '2019-01-01' },
        { id: 1, title: 'First', release_date: '1974-01-01' },
      ],
    }),
  )
  const { films } = await fetchCollection(1, session)
  expect(films.map((film) => film.id)).toEqual([1, 2, 3])
})

const season = {
  id: 11,
  name: 'Season 1',
  season_number: 1,
  episode_count: 8,
  air_date: '2021-01-01',
  poster_path: null,
}
const ferryStreet = {
  ...details,
  original_name: 'Kompová ulica',
  networks: [{ id: 7, name: 'Harbour TV' }],
  keywords: { results: [] },
  id: 1,
  name: 'Ferry Street',
  overview: '',
  first_air_date: '2021-01-01',
  last_air_date: '2023-05-01',
  in_production: false,
  episode_run_time: [],
  number_of_episodes: 24,
  last_episode_to_air: { runtime: 52, season_number: 1, episode_number: 8 },
  next_episode_to_air: null,
  poster_path: '/show.jpg',
  vote_average: 8,
  vote_count: 10,
  genres: [],
  created_by: [],
  seasons: [season],
  aggregate_credits: {
    cast: [
      {
        id: 1,
        name: 'Ilse Marlow',
        order: 0,
        total_episode_count: 9,
        roles: [{ character: 'Ada' }, { character: '' }, { character: 'Eva' }],
      },
    ],
    crew: [],
  },
  videos: { results: [] },
  content_ratings: { results: [{ iso_3166_1: 'SK', rating: '15' }] },
  'watch/providers': { results: {} },
  recommendations: { results: [] },
}

test('turns the TMDB answer into our own show', async () => {
  fetchMock.mockImplementation(answer(ferryStreet))
  expect(await fetchShow(1, 'SK', session)).toMatchObject({
    title: 'Ferry Street',
    overview: null,
    year: 2021,
    endYear: 2023,
    runtime: 52,
    certification: '15',
    cast: [{ name: 'Ilse Marlow', role: 'Ada, Eva' }],
    seasons: [{ number: 1, episodes: 8, year: 2021 }],
  })
})

test('finds a season with its episodes', async () => {
  const episode = {
    id: 5,
    name: 'Low Water',
    overview: '',
    air_date: null,
    episode_number: 1,
    runtime: null,
    vote_average: 0,
    vote_count: 0,
  }
  fetchMock.mockImplementation(
    answer({ ...ferryStreet, 'season/1': { episodes: [episode] } }),
  )
  expect(await fetchSeason(1, 1, session)).toMatchObject({
    name: 'Season 1',
    poster: 'https://image.tmdb.org/t/p/{size}/show.jpg',
    show: { title: 'Ferry Street' },
    episodes: [{ name: 'Low Water', overview: null, rating: null }],
  })
  fetchMock.mockImplementation(answer(ferryStreet))
  await expect(fetchSeason(1, 9, session)).rejects.toMatchObject({
    code: 'not_found',
  })
})

test('sorts the work of a person', async () => {
  const film = (id: number, year: string, votes: number) => ({
    id,
    media_type: 'movie',
    title: `Film ${id}`,
    poster_path: '/p.jpg',
    release_date: year && `${year}-01-01`,
    vote_count: votes,
  })
  fetchMock.mockImplementation(
    answer({
      id: 1,
      name: 'Ilse Marlow',
      known_for_department: 'Directing',
      also_known_as: [],
      external_ids: {},
      images: { profiles: [] },
      combined_credits: {
        cast: [{ ...film(1, '2001', 900), character: 'Ada' }],
        crew: [
          { ...film(2, '2010', 5), job: 'Director', department: 'Directing' },
          { ...film(3, '', 0), job: 'Director', department: 'Directing' },
          { ...film(4, '1999', 80), job: 'Director', department: 'Directing' },
          {
            ...film(4, '1999', 80),
            job: 'Co-Director',
            department: 'Directing',
          },
        ],
      },
    }),
  )
  const person = await fetchPerson(1, session)
  expect(person.knownFor.map((title) => title.id)).toEqual([4, 2, 3])
  expect(person.credits.map((group) => group.department)).toEqual([
    'Directing',
    'Acting',
  ])
  expect(person.credits[0].titles.map((title) => title.id)).toEqual([3, 2, 4])
  expect(person.credits[0].titles[2].role).toBe('Director, Co-Director')
})

test('finds the films to come of a followed person', async () => {
  const film = (id: number, release_date: string) => ({
    ...{ id, title: `Film ${id}`, release_date },
  })
  fetchMock.mockImplementation(
    answer({
      name: 'Ilse Marlow',
      movie_credits: {
        cast: [
          { ...film(1, '2027-05-01'), character: 'Ada' },
          { ...film(2, '2026-12-30'), character: 'Ada' },
          { ...film(3, ''), character: 'Ada' },
          { ...film(4, '2027-01-01'), character: 'Self (archive footage)' },
        ],
        crew: [
          { ...film(1, '2027-05-01'), job: 'Director' },
          { ...film(5, '2027-02-01'), job: 'Producer' },
          { ...film(6, '2026-12-31'), job: 'Director' },
        ],
      },
    }),
  )
  const now = new Date('2026-12-31T12:00:00Z')
  const person = await fetchFollowed(1, session, now)
  expect(person?.films.map(({ id, date }) => [id, date])).toEqual([
    [1, '2027-05-01'],
    [6, '2026-12-31'],
  ])
})

test('waits and retries once when TMDB limits us', async () => {
  fetchMock
    .mockImplementationOnce(answer({}, { status: 429 }))
    .mockImplementationOnce(answer(lighthouse))
  const film = fetchFilm(1, 'SK', session)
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
  const result = expect(fetchFilm(1, 'SK', session)).rejects.toMatchObject({
    code,
  })
  await vi.runAllTimersAsync()
  await result
})

test('fills gaps in a translation from English', async () => {
  const slovak = { ...session, locale: 'sk' } as const
  const similar = { id: 2, poster_path: null, title: '크로스' }
  fetchMock.mockImplementation(async (url) => {
    const { pathname, searchParams } = new URL(String(url))
    if (pathname.endsWith('/recommendations')) {
      expect(searchParams.get('language')).toBe('en-US')
      return Response.json({ results: [{ ...similar, title: 'Cross' }] })
    }
    expect(searchParams.get('language')).toBe('sk-SK')
    return Response.json({
      ...lighthouse,
      title: 'Cestovný poriadok majáka',
      overview: '',
      recommendations: { results: [similar] },
      translations: {
        translations: [
          { iso_639_1: 'en', data: { title: '', overview: 'In English.' } },
        ],
      },
    })
  })
  expect(await fetchFilm(1, 'SK', slovak)).toMatchObject({
    title: 'Cestovný poriadok majáka',
    overview: 'In English.',
    similar: [{ id: 2, title: 'Cross' }],
  })
})

test('is only sure of a film when name and year leave no doubt', async () => {
  const entry = (id: number, title: string, year: number) => ({
    ...{ id, title, vote_average: 7, release_date: `${year}-05-01` },
  })
  fetchMock.mockImplementation(
    answer({
      results: [
        entry(1, 'Low Tide', 1990),
        entry(2, 'Low Tide!', 2021),
        entry(3, 'Low Tide, High Ceiling', 2022),
      ],
    }),
  )
  const match = (year: number) =>
    matchFilm({ name: 'Low tide', year }, session).then(({ sure }) => sure?.id)
  expect(await match(2021)).toBe(2)
  // Festival and cinema premieres can fall in different years.
  expect(await match(2022)).toBe(2)
  expect(await match(2005)).toBeUndefined()
})

test('names a title in a script the reader knows on the pages below it', async () => {
  fetchMock.mockImplementation(
    answer({
      ...lighthouse,
      title: '灯台の時刻表',
      translations: {
        translations: [
          { iso_639_1: 'en', data: { title: 'The Lighthouse Timetable' } },
        ],
      },
    }),
  )
  const slovak = { ...session, locale: 'sk' } as const
  expect(await fetchCredits('film', 1, slovak)).toMatchObject({
    title: 'The Lighthouse Timetable',
  })
})
