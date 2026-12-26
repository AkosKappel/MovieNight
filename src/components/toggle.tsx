import type { ReactNode } from 'react'

export const chip =
  'inline-flex min-h-12 items-center rounded-button bg-chip px-5 font-bold aria-pressed:bg-ground-ink aria-pressed:text-ground'

/** A choice that is on or off. */
export function Toggle({
  on,
  onClick,
  children,
}: {
  on: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={chip}>
      {children}
    </button>
  )
}
