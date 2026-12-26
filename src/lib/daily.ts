const DAY = 24 * 60 * 60 * 1000
const FIRST_DAY = '2026-12-26'

/** The entry of a day such as "2026-12-26". The list comes round again. */
export function ofDay<T>(list: readonly T[], day: string): T {
  const number = Math.round((Date.parse(day) - Date.parse(FIRST_DAY)) / DAY)
  return list[((number % list.length) + list.length) % list.length]
}

/** What was played today, or `none`. Yesterday's is forgotten. */
export function readPlayed<T>(name: string, day: string, none: T): T {
  try {
    const saved = JSON.parse(localStorage.getItem(name) ?? '{}')
    return saved.day === day ? (saved.played ?? none) : none
  } catch {
    return none
  }
}

export function savePlayed(name: string, day: string, played: unknown) {
  try {
    localStorage.setItem(name, JSON.stringify({ day, played }))
  } catch {
    // A puzzle works without storage, only a reload starts it again.
  }
}
