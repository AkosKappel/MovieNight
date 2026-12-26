import { useHydrated } from '@tanstack/react-router'
import type { ReactNode } from 'react'

export function Select({
  label,
  value,
  chosen = false,
  onChange,
  children,
}: {
  label: string
  value: string
  /** Stands out when something other than the default is chosen. */
  chosen?: boolean
  onChange: (value: string) => void
  children: ReactNode
}) {
  // A choice made before the script runs would be lost.
  const hydrated = useHydrated()
  return (
    <span
      className={`relative max-w-full shrink-0 rounded-button ${chosen ? 'bg-ground-ink text-ground' : 'bg-chip'}`}
    >
      <select
        aria-label={label}
        value={value}
        disabled={!hydrated}
        onChange={(event) => onChange(event.target.value)}
        className="field-sizing-content min-h-12 max-w-full cursor-pointer appearance-none rounded-button bg-inherit pr-11 pl-5 font-bold disabled:opacity-100"
      >
        {children}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 12 8"
        className="stroke-2.5 pointer-events-none absolute top-1/2 right-4 w-3 -translate-y-1/2 fill-none stroke-current"
      >
        <path d="m1 1 5 5 5-5" />
      </svg>
    </span>
  )
}
