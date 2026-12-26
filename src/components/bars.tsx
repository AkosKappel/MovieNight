import type { ReactNode } from 'react'

interface Bar {
  id: string | number
  label: ReactNode
  /** For screen readers, when the label is short for the eye. */
  name?: string
  count: number
}

/** Counts over time or along a scale. Every bar shows its number, so there is nothing to look up. */
export function Columns({ label, bars }: { label: string; bars: Bar[] }) {
  const most = Math.max(1, ...bars.map(({ count }) => count))
  return (
    <ol
      aria-label={label}
      className="grid h-56 auto-cols-fr grid-flow-col gap-0.5 sm:gap-1.5"
    >
      {bars.map(({ id, label, name, count }) => (
        <li
          key={id}
          className="grid min-w-0 grid-rows-[1fr_auto] justify-items-center gap-2"
        >
          <span className="flex w-full max-w-12 flex-col justify-end">
            <span className="text-center font-bold tabular-nums">
              {count > 0 ? count : <span className="sr-only">0</span>}
            </span>
            <span
              aria-hidden="true"
              className="rounded-t-md bg-ground-ink"
              // A bar of one must stay visible beside a bar of hundreds.
              style={{
                height: count ? `max(3px, ${(count / most) * 82}%)` : 0,
              }}
            />
            <span aria-hidden="true" className="h-0.5 bg-chip" />
          </span>
          <span className="text-sm leading-tight whitespace-nowrap">
            {name ? (
              <>
                <span aria-hidden="true">{label}</span>
                <span className="sr-only">{name}</span>
              </>
            ) : (
              label
            )}
          </span>
        </li>
      ))}
    </ol>
  )
}

/** Counts of things with names, the largest first. */
export function Rows({ label, bars }: { label: string; bars: Bar[] }) {
  const most = Math.max(1, ...bars.map(({ count }) => count))
  return (
    <ol aria-label={label} className="grid gap-3">
      {bars.map(({ id, label, count }) => (
        <li key={id} className="grid gap-1">
          <span className="flex justify-between gap-4 text-lg leading-tight">
            <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
            <strong className="tabular-nums">{count}</strong>
          </span>
          <span
            aria-hidden="true"
            className="h-2.5 rounded-r-md bg-ground-ink"
            style={{ width: `${(count / most) * 100}%` }}
          />
        </li>
      ))}
    </ol>
  )
}
