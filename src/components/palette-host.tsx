import { lazy, Suspense, useEffect, useState } from 'react'

import { loadPalette, openPalette, usePaletteOpen } from '@/lib/palette-state'

const CommandPalette = lazy(loadPalette)

/** Ctrl+K, or a slash outside of a field, opens the palette on every page. */
export function PaletteHost() {
  const open = usePaletteOpen()
  const [used, setUsed] = useState(false)
  if (open && !used) setUsed(true)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      const byShortcut =
        event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey)
      const bySlash =
        event.key === '/' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !target.closest('input, textarea, select, [contenteditable]')
      if (!byShortcut && !bySlash) return
      event.preventDefault()
      // Another dialog keeps what it began.
      if (!document.querySelector('dialog[open]')) openPalette()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    used && (
      <Suspense>
        <CommandPalette open={open} />
      </Suspense>
    )
  )
}
