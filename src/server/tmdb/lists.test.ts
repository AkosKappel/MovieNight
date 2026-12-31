import { expect, test, vi } from 'vitest'

import { filmFilters, headingFor, tvFilters } from '@/lib/browse'
import { discoverParams, fetchTitles } from './lists'
import { fetchServices } from './services'

const today = new Date('2026-12-26T12:00:00Z')

test('asks for films in cinemas around today, for Slovakia by Czech dates', () => {
  expect(
    discoverParams(
      'film',
      { list: 'in-cinemas', genre: 27, from: 1990, services: [8] },
      'SK',
      today,
    ),
  ).toEqual({
    include_adult: 'false',
    sort_by: 'popularity.desc',
    with_genres: '27',
    region: 'CZ',
    with_release_type: '2|3',
    'release_date.gte': '2026-11-11',
    'release_date.lte': '2026-12-26',
  })
})

test('combines a list with filters', () => {
  expect(
    discoverParams(
      'tv',
      { list: 'top-rated', from: 2010, to: 2019, rating: 8, language: 'ko' },
      'SK',
      today,
    ),
  ).toMatchObject({
    sort_by: 'vote_average.desc',
    'vote_count.gte': '50',
    'vote_average.gte': '8',
    with_original_language: 'ko',
    'first_air_date.gte': '2010-01-01',
    'first_air_date.lte': '2019-12-31',
    without_genres: '10763,10767,10766',
  })
})

test('orders by date without unreleased titles, inside chosen years too', () => {
  expect(
    discoverParams(
      'film',
      { sort: 'newest', from: 2020, to: 2029, studio: 5 },
      'SK',
      today,
    ),
  ).toMatchObject({
    sort_by: 'primary_release_date.desc',
    'primary_release_date.gte': '2020-01-01',
    'primary_release_date.lte': '2026-12-26',
    with_companies: '5',
  })
  expect(
    discoverParams('tv', { list: 'top-rated', sort: 'oldest' }, 'SK', today),
  ).toMatchObject({ sort_by: 'vote_average.desc' })
})

test('any of the chosen services will do, in the region of the visitor', () => {
  expect(
    discoverParams('film', { services: [8, 337] }, 'SK', today),
  ).toMatchObject({
    watch_region: 'SK',
    with_watch_providers: '8|337',
    with_watch_monetization_types: 'flatrate|free|ads',
  })
})

test('leaves films of unknown length out of the short ones', () => {
  expect(
    discoverParams('film', { length: 'short' }, 'SK', today),
  ).toMatchObject({
    'with_runtime.gte': '1',
    'with_runtime.lte': '89',
  })
})

test('wants all of several genres and leaves others out', () => {
  expect(
    discoverParams('film', { genre: [27, 35], without: [16] }, 'SK', today),
  ).toMatchObject({ with_genres: '27,35', without_genres: '16' })
  // What fills every TV list stays out as well.
  const filters = { without: [35, 10767] }
  expect(discoverParams('tv', filters, 'SK', today)).toMatchObject({
    without_genres: '35,10767,10763,10766',
  })
  expect(filters.without).toEqual([35, 10767])
})

test('an open range of years has one limit', () => {
  const params = discoverParams('film', { to: 1959 }, 'SK', today)
  expect(params['primary_release_date.lte']).toBe('1959-12-31')
  expect(params).not.toHaveProperty('primary_release_date.gte')
})

test('asks for what is trending without any filter', async () => {
  const fetch = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () =>
      Response.json({ results: [], total_pages: 0, total_results: 0 }),
    )
  const session = { token: 'token', locale: 'en' } as const
  await fetchTitles('tv', { list: 'trending', genre: 80 }, 'SK', session, 2)
  await fetchTitles('film', { list: 'trending', when: 'day' }, 'SK', session)
  const [week, day] = fetch.mock.calls.map(([url]) => String(url))
  expect(week).toMatch(/\/trending\/tv\/week\?language=en-US&page=2$/)
  expect(day).toContain('/trending/movie/day?')
})

test('ignores invalid values in the address', () => {
  expect(
    filmFilters.parse({
      list: 'on-air',
      genre: 10765,
      from: 99,
      without: [27, 1],
      rating: '7',
      language: 'xx',
      length: 'long',
    }),
  ).toEqual({ length: 'long' })
  expect(tvFilters.parse({ list: 'on-air', genre: 10765 })).toEqual({
    list: 'on-air',
    genre: 10765,
  })
})

test.each([
  ['film', {}, 'Popular films'],
  ['film', { genre: 27 }, 'Horror films'],
  ['film', { genre: 27, list: 'in-cinemas' }, 'Horror films in cinemas'],
  ['tv', { genre: 80, list: 'top-rated' }, 'Top rated crime shows'],
  ['tv', { list: 'on-air' }, 'Shows on air this week'],
  ['tv', { list: 'trending', genre: 80 }, 'Trending shows'],
] as const)('names the list %s %o', (kind, filters, heading) => {
  expect(headingFor(kind, filters)).toBe(heading)
})

test('takes no name from several genres', () => {
  expect(headingFor('film', { genre: [27, 35] })).toBe('Popular films')
})

test('lists streaming services once, without shops, well-known ones first', async () => {
  const entry = (id: number, name: string, priority: number) => ({
    provider_id: id,
    provider_name: name,
    logo_path: null,
    display_priority: 0,
    display_priorities: { SK: priority },
  })
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
    Response.json({
      results: [
        entry(9001, 'Second Screen', 2),
        entry(9002, 'First Screen', 1),
        entry(9003, 'First Screen Amazon Channel', 3),
        entry(10, 'A shop', 4),
        entry(8, 'Well known', 40),
      ],
    }),
  )
  const services = await fetchServices('SK', {
    token: 'token',
    locale: 'en',
  })
  expect(services.map(({ name }) => name)).toEqual([
    'Well known',
    'First Screen',
    'Second Screen',
  ])
})
