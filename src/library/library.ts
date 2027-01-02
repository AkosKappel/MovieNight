import { useSyncExternalStore } from 'react'

import { keepLibraryPages } from '@/lib/offline'
import { m } from '@/paraglide/messages.js'
import { getLocale } from '@/paraglide/runtime.js'
import type { Undo } from './db'
import { dismiss, notify } from './notices'
import type { Library } from './types'

/** Undefined until it is read, null when the browser refuses to store anything. */
let current: Library | null | undefined
const listeners = new Set<() => void>()
let started = false

function publish(library: Library | null) {
  current = library
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (!started) {
    started = true
    start().catch(() => publish(null))
  }
  return () => listeners.delete(listener)
}

// The database is loaded after the page, which works without it.
async function start() {
  const [{ watchLibrary }, { refresh, usedKeys }] = await Promise.all([
    import('./db'),
    import('./refresh'),
  ])
  watchLibrary(
    (library) => {
      publish(library)
      refresh(getLocale())
      if (usedKeys(library).size > 0 || library.people.length > 0) {
        keepLibraryPages()
      }
    },
    () => publish(null),
  )
}

/** What the user keeps, always up to date. The server does not know it. */
export const useLibrary = () =>
  useSyncExternalStore(
    subscribe,
    () => current,
    () => undefined,
  )

/** Changes the library, says so, and offers to take it back. */
export async function edit(
  message: string | null,
  work: (db: typeof import('./db')) => Promise<Undo | unknown>,
) {
  try {
    const undo = await work(await import('./db'))
    if (message) {
      notify(message, typeof undo === 'function' ? (undo as Undo) : undefined)
    } else {
      // An older "Undo" would take this change back as well.
      dismiss()
    }
    // Asks the browser not to clear the library when space runs short.
    if (!(await navigator.storage?.persisted?.())) {
      await navigator.storage?.persist?.()
    }
  } catch {
    notify(m.library_not_saved())
  }
}

/** The user's day, such as "2026-12-26". */
export function today(offset = 0) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}
