import { useSyncExternalStore } from 'react'

import { getLocale } from '@/paraglide/runtime.js'

const PREPARED = 'movienight-offline'
const PAGES = [
  '/offline',
  '/library',
  '/library/for-you',
  '/library/coming',
  '/library/seen',
  '/library/favourites',
  '/library/collections',
  '/library/statistics',
  '/library/world',
  '/library/year',
  '/library/data',
]
/** The page's own requests go first. */
const DELAY = 4_000

// The development server changes its files all the time.
const isPossible = () => import.meta.env.PROD && 'serviceWorker' in navigator

/** Keeps visited pages for use without a connection (public/sw.js). */
export function setUpOffline() {
  if (!isPossible()) return
  const timer = setTimeout(() => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Refused, such as in a private window: the app works, only not offline.
    })
  }, DELAY)
  return () => clearTimeout(timer)
}

let asked = false
/**
 * Keeps the library's pages as well. Only for visitors who have a library, because the server
 * has to draw every one of these pages.
 */
export function keepLibraryPages() {
  if (asked || !isPossible()) return
  asked = true
  setTimeout(() => {
    prepare().catch(() => {
      // The next visit tries again.
    })
  }, DELAY)
}

async function prepare() {
  const version = `${__BUILD__} ${getLocale()}`
  if (localStorage.getItem(PREPARED) === version) return
  const { active } = await navigator.serviceWorker.ready
  const channel = new MessageChannel()
  channel.port1.onmessage = () => localStorage.setItem(PREPARED, version)
  // What this page has loaded includes parts that no page names, such as the database.
  const assets = performance
    .getEntriesByType('resource')
    .map(({ name }) => new URL(name))
    .filter(
      ({ origin, pathname }) =>
        origin === window.location.origin && pathname.startsWith('/assets/'),
    )
    .map(({ pathname }) => pathname)
  active?.postMessage({ pages: PAGES, assets }, [channel.port2])
}

/** Not in every browser, so not in TypeScript's library. */
interface InstallPrompt extends Event {
  prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }>
}
let install: InstallPrompt | undefined
const listeners = new Set<() => void>()
function setInstall(event: InstallPrompt | undefined) {
  install = event
  for (const listener of listeners) listener()
}
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) =>
    setInstall(event as InstallPrompt),
  )
  window.addEventListener('appinstalled', () => setInstall(undefined))
}

/** Opens the browser's own question; undefined where it does not offer to install. */
export function useInstall() {
  const event = useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => install,
    () => undefined,
  )
  return (
    event &&
    (async () => {
      await event.prompt()
      // The browser accepts it only once.
      setInstall(undefined)
    })
  )
}

export const useOnline = () =>
  useSyncExternalStore(
    (listener) => {
      window.addEventListener('online', listener)
      window.addEventListener('offline', listener)
      return () => {
        window.removeEventListener('online', listener)
        window.removeEventListener('offline', listener)
      }
    },
    () => navigator.onLine,
    () => true,
  )
