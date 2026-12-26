import { Link, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'

import { m } from '@/paraglide/messages.js'
import { Icon } from './icons'

const item =
  'flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-[0.8125rem] font-bold underline-offset-8 decoration-2 aria-[current=page]:bg-film-ink aria-[current=page]:text-film sm:flex-none sm:flex-row sm:gap-2 sm:px-3 sm:text-[1.0625rem] sm:hover:underline sm:aria-[current=page]:bg-transparent sm:aria-[current=page]:text-current sm:aria-[current=page]:underline'

const links = [
  { to: '/films', label: m.nav_films, icon: 'film' },
  { to: '/tv', label: m.nav_tv, icon: 'tv' },
  { to: '/tonight', label: m.nav_tonight, icon: 'moon' },
  { to: '/library', label: m.nav_library, icon: 'library' },
  { to: '/search', label: m.nav_search, icon: 'search' },
] as const

/** Takes the colours of the page it stands on. On a phone the links are at the bottom. */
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
      <nav
        aria-label={m.nav_main()}
        className="fixed inset-x-0 bottom-0 z-20 flex h-(--bar) items-start gap-1 bg-film px-2 pt-2 text-film-ink sm:static sm:-mr-3 sm:h-auto sm:gap-0 sm:bg-transparent sm:p-0 sm:text-inherit"
      >
        {links.map(({ to, label, icon }) => (
          <Link
            key={to}
            to={to}
            className={item}
            aria-keyshortcuts={to === '/search' ? '/' : undefined}
            activeOptions={{ exact: to !== '/library', includeSearch: false }}
          >
            <Icon
              name={icon}
              className={`size-5 ${to === '/search' ? '' : 'sm:hidden'}`}
            />
            {label()}
          </Link>
        ))}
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
