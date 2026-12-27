import { expect, test } from 'vitest'

import { pageHead, subpageHead } from './head'

const film = { kind: 'film', id: 1, title: 'Glasshouse', year: 2022 } as const

test('describes a page on one line, and never leaves it without a text', () => {
  const described = (text?: string) =>
    pageHead('Glasshouse', { text }).meta.find(
      (tag) => 'name' in tag && tag.name === 'description',
    )
  expect(described('One.\n\nTwo.')).toMatchObject({ content: 'One. Two.' })
  expect(described()).toMatchObject({
    content: expect.stringContaining('Films and TV shows'),
  })
})

test('keeps a page without reviews out of search engines', () => {
  const noindex = { name: 'robots', content: 'noindex' }
  const head = (reviews: unknown[]) =>
    subpageHead({ ...film, reviews }, 'Reviews', 'reviews') as ReturnType<
      typeof pageHead
    >
  expect(head([]).meta).toContainEqual(noindex)
  expect(head([{}]).meta).not.toContainEqual(noindex)
  expect(head([{}]).links).toEqual([
    {
      rel: 'canonical',
      href: 'https://movienight.akoskappel.dev/film/1/reviews',
    },
  ])
})
