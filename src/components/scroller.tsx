import type { ReactNode } from 'react'

import { m } from '@/paraglide/messages.js'

/** A row that scrolls sideways, by touch, wheel, scrollbar or arrow keys. */
export function Scroller({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <section
      aria-label={m.scrollable({ label })}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolling area must be reachable by keyboard
      tabIndex={0}
      // Positioned, so that hidden labels inside are clipped too.
      className="relative snap-x [scroll-padding-inline:var(--gutter)] [scrollbar-width:thin] [scrollbar-color:color-mix(in_srgb,currentColor_45%,transparent)_transparent] overflow-x-auto pb-3 focus-visible:-outline-offset-4"
    >
      <ul className="flex w-max gap-3 gutter">{children}</ul>
    </section>
  )
}
