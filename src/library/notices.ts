import { useSyncExternalStore } from 'react'

import type { Undo } from './db'

interface Notice {
  message: string
  undo?: Undo
}

let current: Notice | null = null
const listeners = new Set<() => void>()

/** Shows a short message. A new one replaces the last. */
export function notify(message: string, undo?: Undo) {
  set({ message, undo })
}

export const dismiss = () => set(null)

function set(notice: Notice | null) {
  current = notice
  for (const listener of listeners) listener()
}

export const useNotice = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => current,
    () => null,
  )
