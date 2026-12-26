import { useSyncExternalStore } from 'react'

const KEY = 'searches'
const KEPT = 6
const none: string[] = []
const listeners = new Set<() => void>()
/** The same array until it changes, as React expects. */
let known: string[] | undefined

function read() {
  if (known) return known
  known = none
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    if (Array.isArray(stored))
      known = stored.filter((one) => typeof one === 'string')
  } catch {
    // Damaged, or no storage at all.
  }
  return known
}

function write(searches: string[]) {
  known = searches
  try {
    localStorage.setItem(KEY, JSON.stringify(searches))
  } catch {
    // Then they last until the page is left.
  }
  for (const listener of listeners) listener()
}

/** Call it when a search led somewhere, not for every letter. */
export function rememberSearch(query: string) {
  const text = query.trim()
  if (text.length < 2) return
  const others = read().filter(
    (one) => one.toLowerCase() !== text.toLowerCase(),
  )
  write([text, ...others].slice(0, KEPT))
}
export const forgetSearches = () => write(none)

/** The latest first, kept in this browser only. */
export const useRecentSearches = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    read,
    () => none,
  )
