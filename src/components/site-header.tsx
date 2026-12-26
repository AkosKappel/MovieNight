import { Link } from '@tanstack/react-router'

/** Takes the colours of the page it stands on. */
export function SiteHeader() {
  return (
    <header className="flex min-h-16 items-center gutter">
      <Link
        to="/"
        className="-mx-2 flex min-h-11 items-center rounded-lg px-2 text-[1.3rem] font-bold tracking-[-0.03em]"
      >
        Movie Night
      </Link>
    </header>
  )
}
