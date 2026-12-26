import { GridSkeleton } from './grid-skeleton'
import { SiteHeader } from './site-header'

/** The shape of most pages, for one that takes longer. */
export function PagePending() {
  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="gutter pt-4 pb-16 outline-none">
        <div
          aria-hidden="true"
          className="skeleton mb-10 h-[clamp(2.75rem,8vw,7rem)] w-2/3 rounded-art"
        />
        <GridSkeleton />
      </main>
    </div>
  )
}
