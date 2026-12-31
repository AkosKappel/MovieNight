import { SITE_URL, titlePath } from '@/lib/head'
import { hasSeen } from './faces'
import { type Key, keyOf, type Library, type StoredTitle } from './types'

const MAX_BYTES = 74

/** Release dates and next episodes as an iCalendar file (RFC 5545). */
export function toCalendar(titles: StoredTitle[], now = new Date()) {
  return calendarOf(
    titles.flatMap(({ key, title, date, ...ref }) =>
      date
        ? {
            ...{ id: key, title, path: titlePath(ref) },
            when: [
              `DTSTART;VALUE=DATE:${date.replaceAll('-', '')}`,
              'TRANSP:TRANSPARENT',
            ],
          }
        : [],
    ),
    now,
  )
}

/** A marathon, at the time of whatever place the calendar is in. */
export const showingsToCalendar = (
  showings: { id: number; title: string; start: Date; end: Date }[],
  now = new Date(),
) =>
  calendarOf(
    showings.map(({ id, title, start, end }) => ({
      ...{ id: `marathon-${id}`, title },
      path: titlePath({ kind: 'film', id }),
      when: [`DTSTART:${stampOf(start)}`, `DTEND:${stampOf(end)}`],
    })),
    now,
  )

/** Such as "20270108T201500". */
const stampOf = (date: Date) =>
  date.toISOString().replace(/[-:]/g, '').slice(0, 15)

function calendarOf(
  dates: { id: string; title: string; path: string; when: string[] }[],
  now: Date,
) {
  const events = dates.flatMap(({ id, title, path, when }) => [
    'BEGIN:VEVENT',
    `UID:${id}@movienight`,
    `DTSTAMP:${stampOf(now)}Z`,
    ...when,
    `SUMMARY:${escaped(title)}`,
    `URL:${new URL(path, SITE_URL).href}`,
    'END:VEVENT',
  ])
  return [
    ...['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Movie Night//EN'],
    ...events,
    'END:VCALENDAR',
  ]
    .map((line) => `${folded(line)}\r\n`)
    .join('')
}

const escaped = (text: string) =>
  text.replace(/[\\;,]/g, (sign) => `\\${sign}`).replace(/\n/g, '\\n')

/** Lines may have 75 bytes; the rest goes on after a space. */
function folded(line: string) {
  const encoder = new TextEncoder()
  let result = ''
  let bytes = 0
  for (const letter of line) {
    const size = encoder.encode(letter).length
    if (bytes + size > MAX_BYTES) {
      result += '\r\n '
      bytes = 1
    }
    result += letter
    bytes += size
  }
  return result
}

/** What the user waits for: the watchlist and the shows they follow. */
export const awaited = ({ entries, episodes, titles }: Library) =>
  [...titles.values()].filter(
    ({ key }) => entries.get(key)?.watchlistedAt || episodes.has(key),
  )

/** A title to come, with the names of the followed people it is there for. */
export type Expected = StoredTitle & { followed?: string[] }

/** Films of followed people, without those the user waits for anyway or has seen. */
export function filmsOfFollowed(library: Library): Expected[] {
  const known = new Set(awaited(library).map(({ key }) => key))
  const films = new Map<Key, Expected & { followed: string[] }>()
  for (const { name, films: theirs } of library.people) {
    for (const film of theirs) {
      const key = keyOf(film)
      if (known.has(key) || hasSeen(library, key)) continue
      const other = films.get(key)
      if (other) other.followed.push(name)
      else films.set(key, { ...film, key, fetchedAt: 0, followed: [name] })
    }
  }
  return [...films.values()]
}

/** Will come, but nobody knows when. */
export const undated = (titles: StoredTitle[]) =>
  titles.filter(
    ({ kind, date, year, inProduction, fetchedAt }) =>
      fetchedAt > 0 && !date && (kind === 'film' ? !year : inProduction),
  )

/** What comes today or later, the soonest first. */
export const upcoming = <T extends StoredTitle>(titles: T[], today: string) =>
  titles
    .filter(({ date }) => date && date.slice(0, 10) >= today)
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''))
