import { Link } from '@tanstack/react-router'

import tmdbLogo from '@/assets/tmdb.svg'

/** The notice TMDB's terms ask for on every page that shows its data. */
export function SiteFooter() {
  return (
    <footer className="flex flex-wrap items-center gap-x-6 gap-y-3 gutter py-6 text-sm">
      <a href="https://www.themoviedb.org" className="rounded py-3">
        <img src={tmdbLogo} alt="TMDB" width={92} height={12} />
      </a>
      <p className="max-w-[62ch] flex-1 basis-72">
        This application uses TMDB and the TMDB APIs but is not endorsed,
        certified, or otherwise approved by TMDB.
      </p>
      <Link
        to="/settings"
        className="flex min-h-11 items-center underline underline-offset-4"
      >
        Where you watch
      </Link>
      <Link
        to="/credits"
        className="flex min-h-11 items-center underline underline-offset-4"
      >
        Credits
      </Link>
    </footer>
  )
}
