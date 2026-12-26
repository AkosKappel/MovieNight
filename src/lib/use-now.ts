import { useSyncExternalStore } from 'react'

const MINUTE = 60_000

/** The current minute, or undefined on the server, which does not know the user's clock. */
export function useNow() {
  const minute = useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / MINUTE),
    () => undefined,
  )
  return minute === undefined ? undefined : new Date(minute * MINUTE)
}

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 5_000)
  return () => clearInterval(timer)
}
