import { SITE_URL, titlePath } from '@/lib/head'
import type { Library, StoredTitle } from './types'

const MAX_BYTES = 74

/** Release dates and next episodes as an iCalendar file (RFC 5545). */
export function toCalendar(titles: StoredTitle[], now = new Date()) {
  const stamp = `${now.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`
  const events = titles.flatMap(({ key, title, date, ...ref }) =>
    date
      ? [
          'BEGIN:VEVENT',
          `UID:${key}@movienight`,
          `DTSTAMP:${stamp}`,
          `DTSTART;VALUE=DATE:${date.replaceAll('-', '')}`,
          `SUMMARY:${escaped(title)}`,
          `URL:${new URL(titlePath(ref), SITE_URL).href}`,
          'TRANSP:TRANSPARENT',
          'END:VEVENT',
        ]
      : [],
  )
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

/** Will come, but nobody knows when. */
export const undated = (titles: StoredTitle[]) =>
  titles.filter(
    ({ kind, date, year, inProduction, fetchedAt }) =>
      fetchedAt > 0 && !date && (kind === 'film' ? !year : inProduction),
  )

/** What comes today or later, the soonest first. */
export const upcoming = (titles: StoredTitle[], today: string) =>
  titles
    .filter(({ date }) => date && date.slice(0, 10) >= today)
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''))
