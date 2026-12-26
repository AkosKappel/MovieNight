import { intlLocale } from './format'

const iso = (date: Date) => date.toISOString().slice(0, 10)

/** Days are written as "2027-01-08", so they never move with the time zone. */
export const addDays = (day: string, count: number) => {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + count)
  return iso(date)
}

/** The same day in another month, or that month's last one. */
export const addMonths = (day: string, count: number) => {
  const [year, month, date] = day.split('-').map(Number)
  const last = new Date(Date.UTC(year, month + count, 0)).getUTCDate()
  return iso(new Date(Date.UTC(year, month - 1 + count, Math.min(date, last))))
}

/** Six weeks from Monday to Sunday that hold the month of this day. */
export const weeksAround = (day: string) => {
  const first = `${day.slice(0, 7)}-01`
  const weekday = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7
  return Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_, i) => addDays(first, week * 7 + i - weekday)),
  )
}

export const weekdays = () =>
  weeksAround('2027-01-01')[0].map((day) => {
    const name = (weekday: 'short' | 'long') =>
      new Date(`${day}T00:00:00Z`).toLocaleDateString(intlLocale(), {
        weekday,
        timeZone: 'UTC',
      })
    return { short: name('short'), long: name('long') }
  })
