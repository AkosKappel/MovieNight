import { useCallback, useSyncExternalStore } from 'react'

/** The palette of a poster, or undefined on the server and until it is known. */
export function usePalette(src: string | undefined) {
  return useSyncExternalStore(
    useCallback(
      (onChange) => {
        let active = Boolean(src)
        if (src) window.posterColours.read(src).then(() => active && onChange())
        return () => {
          active = false
        }
      },
      [src],
    ),
    () => (src ? window.posterColours.known.get(src) : undefined),
    () => undefined,
  )
}
