import { useRouterState } from '@tanstack/react-router'

import { m } from '@/paraglide/messages.js'

/** A thin line at the top while the next page is on its way. */
export function Progress() {
  const loading = useRouterState({ select: (state) => state.isLoading })
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 top-0 z-50"
    >
      {loading && (
        <>
          <span className="sr-only">{m.loading()}</span>
          <div className="progress h-1 bg-(--page-ink,var(--color-ground-ink))" />
        </>
      )}
    </div>
  )
}

/** Whether this page is being loaded again, such as with another filter. */
export const useRefreshing = () =>
  useRouterState({
    select: ({ isLoading, location, resolvedLocation }) =>
      isLoading && location.pathname === resolvedLocation?.pathname,
  })
