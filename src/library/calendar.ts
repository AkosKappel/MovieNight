import { SITE_URL, titlePath } from '@/lib/head'
import type { StoredTitle } from './types'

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

/** What is still to come, the soonest first. */
export const upcoming = (titles: StoredTitle[], today: string) =>
  titles
    .filter(({ date }) => date && date > today)
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? ''))
