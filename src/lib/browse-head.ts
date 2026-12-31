import { m } from '@/paraglide/messages.js'
import type { Subject } from '@/server/tmdb/lists'
import {
  type Filters,
  headingFor,
  type Kind,
  mainGenre,
  subjectOf,
} from './browse'
import { pageHead } from './head'

/** Lists, genres and subjects are pages worth finding; other filters are not. */
export function browseHead(
  kind: Kind,
  filters: Filters,
  subject: Subject | null | undefined,
) {
  const about = subjectOf(filters)
  const genre = mainGenre(filters)
  const plain = Object.entries(filters).every(
    ([key, value]) =>
      value === undefined ||
      ['list', genre && 'genre', about?.type].includes(key),
  )
  const query = new URLSearchParams()
  if (filters.list) query.set('list', filters.list)
  if (genre) query.set('genre', String(genre))
  if (about) query.set(about.type, String(about.id))
  const path = kind === 'film' ? '/films' : '/tv'
  const heading = headingFor(kind, filters)
  const title = subject ? `${subject.name}: ${heading}` : heading
  return pageHead(title, {
    text: m.browse_text({ heading: title }),
    path: plain ? `${path}${query.size ? `?${query}` : ''}` : undefined,
  })
}
