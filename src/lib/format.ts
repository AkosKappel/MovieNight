import { m } from '@/paraglide/messages.js'
import { getLocale, type Locale } from '@/paraglide/runtime.js'

/** Each language in its own words, for those who cannot read the current one. */
export const languageNames: Record<Locale, string> = {
  en: 'English',
  sk: 'Slovenčina',
  hu: 'Magyar',
}

const formats: Record<Locale, string> = {
  en: 'en-GB',
  sk: 'sk-SK',
  hu: 'hu-HU',
}
/** The visitor's language as `Intl` knows it, with European dates and times. */
export const intlLocale = () => formats[getLocale()]

export function formatRuntime(minutes: number) {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return [
    hours && m.unit_hours({ count: hours }),
    rest && m.unit_minutes({ count: rest }),
  ]
    .filter(Boolean)
    .join(' ')
}

export const formatTime = (date: Date) =>
  date.toLocaleTimeString(intlLocale(), { hour: '2-digit', minute: '2-digit' })

/** The time on the user's clock when a film started at `start` is over. */
export const formatEnd = (start: Date, minutes: number) =>
  formatTime(new Date(start.getTime() + minutes * 60_000))

export const formatRating = (rating: number) =>
  rating.toLocaleString(intlLocale(), {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })

export const formatMoney = (dollars: number) =>
  dollars.toLocaleString(intlLocale(), {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  })

// Names that need an article in an English sentence. Rare ones may be missing.
const withArticle = new Set(['AE', 'BS', 'DO', 'GB', 'MV', 'NL', 'PH', 'US'])

const displayName = (type: 'region' | 'language', code: string) => {
  try {
    return new Intl.DisplayNames(intlLocale(), { type }).of(code) ?? code
  } catch {
    // TMDB has a few codes that are no standard ones.
    return code
  }
}
/** Codes of TMDB for countries that are gone and that no standard has. */
const formerCountries: Record<string, () => string> = {
  XC: m.country_czechoslovakia,
  XG: m.country_east_germany,
}
export const regionName = (region: string) =>
  formerCountries[region]?.() ?? displayName('region', region)
export const languageName = (code: string) => displayName('language', code)

/** For use in a sentence. */
export function formatRegion(region: string) {
  const name = regionName(region)
  return getLocale() === 'en' && withArticle.has(region) ? `the ${name}` : name
}

/** A date without a time, such as "2027-01-08", as "8 January 2027". */
export function formatDate(date: string) {
  return new Date(`${date.slice(0, 10)}T00:00:00Z`).toLocaleDateString(
    intlLocale(),
    { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' },
  )
}

/** "2027-01" as "January 2027". */
export const formatMonth = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString(intlLocale(), {
    ...{ month: 'long', year: 'numeric', timeZone: 'UTC' },
  })

/** Without accents and capitals, for comparing. */
export const plain = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

export const capitalize = (text: string) =>
  text.charAt(0).toLocaleUpperCase(intlLocale()) + text.slice(1)

export const byName = (a: { name: string }, b: { name: string }) =>
  a.name.localeCompare(b.name, intlLocale())

/** Such as "Friday", for a day without a time. */
export const formatWeekday = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString(intlLocale(), {
    ...{ weekday: 'long', timeZone: 'UTC' },
  })

/** "Tomorrow", "In 12 days"; from two months on in months. */
export function formatDaysUntil(day: string, today: string) {
  const days = Math.round((Date.parse(day) - Date.parse(today)) / 86_400_000)
  const format = new Intl.RelativeTimeFormat(intlLocale(), { numeric: 'auto' })
  return capitalize(
    days < 60
      ? format.format(days, 'day')
      : days < 700
        ? format.format(Math.round(days / 30.4), 'month')
        : format.format(Math.round(days / 365), 'year'),
  )
}

/** Full years between two days such as "1950-12-28". */
export const ageAt = (born: string, day: string) =>
  Number(day.slice(0, 4)) -
  Number(born.slice(0, 4)) -
  (day.slice(5) < born.slice(5) ? 1 : 0)
