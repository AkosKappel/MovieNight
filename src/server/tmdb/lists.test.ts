import { expect, test } from 'vitest'

import { filmFilters, headingFor, tvFilters } from '@/lib/browse'
import { discoverParams } from './lists'

const today = new Date('2026-12-26T12:00:00Z')

test('asks for films in cinemas around today and in the region', () => {
  expect(
    discoverParams(
      'film',
      { list: 'in-cinemas', genre: 27, decade: 1990 },
      'SK',
      today,
    ),
  ).toEqual({
    include_adult: 'false',
    sort_by: 'popularity.desc',
    with_genres: '27',
    region: 'SK',
    with_release_type: '2|3',
    'release_date.gte': '2026-11-11',
    'release_date.lte': '2026-12-26',
  })
})

test('combines a list with filters', () => {
  expect(
    discoverParams(
      'tv',
      { list: 'top-rated', decade: 2010, rating: 8, language: 'ko' },
      'SK',
      today,
    ),
  ).toMatchObject({
    sort_by: 'vote_average.desc',
    'vote_count.gte': '300',
    'vote_average.gte': '8',
    with_original_language: 'ko',
    'first_air_date.gte': '2010-01-01',
    'first_air_date.lte': '2019-12-31',
    without_genres: '10763,10767',
  })
})

test('ignores invalid values in the address', () => {
  expect(
    filmFilters.parse({
      list: 'on-air',
      genre: 10765,
      decade: 1999,
      rating: '7',
      language: 'xx',
      pages: 99,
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
] as const)('names the list %s %o', (kind, filters, heading) => {
  expect(headingFor(kind, filters)).toBe(heading)
})
