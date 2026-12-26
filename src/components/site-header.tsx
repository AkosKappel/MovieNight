import { Link, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'

import { m } from '@/paraglide/messages.js'

const item =
  'flex min-h-11 items-center rounded-lg px-2 font-bold underline-offset-8 decoration-2 hover:underline aria-[current=page]:underline sm:px-3'

/** Takes the colours of the page it stands on. */
export function SiteHeader() {
  useSearchShortcut()
  return (
    <header className="flex min-h-16 items-center justify-between gap-2 gutter">
      <Link
        to="/"
        className="-mx-2 flex min-h-11 items-center rounded-lg px-2 text-[1.3rem] font-bold tracking-[-0.03em]"
      >
        Movie Night
      </Link>
      <nav aria-label={m.nav_main()} className="-mr-2 flex sm:-mr-3">
        <Link
          to="/films"
          className={item}
          activeOptions={{ exact: true, includeSearch: false }}
        >
          {m.nav_films()}
        </Link>
        <Link
          to="/tv"
          className={item}
          activeOptions={{ exact: true, includeSearch: false }}
        >
          {m.nav_tv()}
        </Link>
        <Link to="/search" className={item} aria-keyshortcuts="/">
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="stroke-2.5 mr-2 hidden size-5 fill-none stroke-current sm:block"
          >
            <circle cx="8.5" cy="8.5" r="6" />
            <path d="m13 13 5 5" strokeLinecap="round" />
          </svg>
          {m.nav_search()}
        </Link>
      </nav>
    </header>
  )
}

/** "/" opens the search, unless it is being typed somewhere. */
function useSearchShortcut() {
  const navigate = useNavigate()
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (
        event.key !== '/' ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        target.closest('input, select, textarea, dialog')
      ) {
        return
      }
      event.preventDefault()
      navigate({ to: '/search' })
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [navigate])
}
