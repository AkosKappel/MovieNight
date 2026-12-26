import { useSyncExternalStore } from 'react'

/** The command palette loads on its first use, so what opens it stands apart. */
let open = false
const listeners = new Set<() => void>()

function set(next: boolean) {
  open = next
  for (const listener of listeners) listener()
}

export const loadPalette = () => import('@/components/command-palette')
/** While the pointer is on its way to the button. */
export const preparePalette = () => {
  // Opening it tries again.
  loadPalette().catch(() => {})
}

export async function openPalette() {
  try {
    await loadPalette()
    set(true)
  } catch {
    // The connection is gone, or the site was updated since this page loaded.
    window.location.assign('/search')
  }
}
export const closePalette = () => set(false)

export const usePaletteOpen = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => open,
    () => false,
  )
