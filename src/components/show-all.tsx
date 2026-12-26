import { useState } from 'react'

import { m } from '@/paraglide/messages.js'

/** The first entries of a long list, and a button for the rest. */
export function useShowAll<T>(items: T[], limit: number) {
  const [all, setAll] = useState(false)
  const folded = !all && items.length > limit
  return {
    shown: folded ? items.slice(0, limit) : items,
    button: folded && (
      <button
        type="button"
        onClick={() => setAll(true)}
        className="min-h-14 justify-self-start rounded-button bg-film px-7 font-bold text-film-ink"
      >
        {m.show_all({ count: items.length })}
      </button>
    ),
  }
}
