import { useSyncExternalStore } from 'react'

export const themes = ['system', 'light', 'dark'] as const
export type Theme = (typeof themes)[number]

const KEY = 'theme'
const FESTIVE = 'festive'
const listeners = new Set<() => void>()

/** Self-contained, because it also runs inside the page before the first paint. */
function apply(theme: string | null, festive: string | null) {
  const root = document.documentElement
  if (theme === 'light' || theme === 'dark') root.dataset.theme = theme
  else delete root.dataset.theme
  if (festive === 'off') root.dataset.festive = 'off'
  else delete root.dataset.festive
}
export const themeScript = `try{(${apply})(localStorage.getItem('${KEY}'),localStorage.getItem('${FESTIVE}'))}catch{}`

function read(): Theme {
  try {
    const stored = localStorage.getItem(KEY)
    return themes.find((theme) => theme === stored) ?? 'system'
  } catch {
    return 'system'
  }
}

export function setTheme(theme: Theme) {
  save(KEY, theme === 'system' ? null : theme)
  apply(theme, isFestive() ? null : 'off')
  for (const listener of listeners) listener()
}

/** Whether the app may dress up for Christmas and the like (`.festive`). */
export function setFestive(on: boolean) {
  save(FESTIVE, on ? null : 'off')
  apply(read(), on ? null : 'off')
  for (const listener of listeners) listener()
}

const isFestive = () => document.documentElement.dataset.festive !== 'off'

function save(key: string, value: string | null) {
  try {
    if (value) localStorage.setItem(key, value)
    else localStorage.removeItem(key)
  } catch {
    // Without storage the choice lasts until the page is left.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useTheme = () =>
  useSyncExternalStore(subscribe, read, () => 'system' as const)
export const useFestive = () =>
  useSyncExternalStore(subscribe, isFestive, () => true)
