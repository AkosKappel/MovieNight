import { useRouterState } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'

import { m } from '@/paraglide/messages.js'

export function LoadMore({ onClick }: { onClick: () => void }) {
  const loading = useRouterState({ select: (state) => state.isLoading })
  return (
    <div className="mt-8 grid justify-items-center gutter">
      <button
        type="button"
        disabled={loading}
        onClick={onClick}
        className="min-h-14 rounded-button bg-ground-ink px-8 font-bold text-ground disabled:opacity-60"
      >
        {loading ? m.loading() : m.browse_more()}
      </button>
    </div>
  )
}

/** After loading more, the keyboard continues at the first new entry of `list`. */
export function useLoadMore(count: number) {
  const list = useRef<HTMLUListElement>(null)
  const firstNew = useRef<number>(null)

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when entries were added
  useEffect(() => {
    if (firstNew.current === null) return
    list.current?.children[firstNew.current]?.querySelector('a')?.focus()
    firstNew.current = null
  }, [count])

  return {
    list,
    remember: () => {
      firstNew.current = count
    },
  }
}
