import type { ReactNode } from 'react'

import { sectionHeading } from './title-sections'

export function HomeSection({
  heading,
  titles,
  more,
  children,
}: {
  heading: string
  /** Without any, the section is left out. */
  titles: unknown[]
  more?: ReactNode
  children: ReactNode
}) {
  if (titles.length === 0) return null
  return (
    <section aria-label={heading} className="grid grid-cols-1 gap-5">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-1 gutter">
        <h2 className={sectionHeading}>{heading}</h2>
        {more}
      </div>
      {children}
    </section>
  )
}
