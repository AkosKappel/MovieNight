import { m } from '@/paraglide/messages.js'
import { FilmColours } from './film-colours'
import { SiteHeader } from './site-header'

/** The shape of the page, in neutral colours, when TMDB takes longer. */
export function TitlePending() {
  return (
    <FilmColours page poster={null} className="min-h-dvh">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="gutter outline-none">
        <p role="status" className="sr-only">
          {m.loading()}
        </p>
        <div
          aria-hidden="true"
          className="grid items-end gap-x-[clamp(1.5rem,4vw,4rem)] gap-y-7 motion-safe:animate-pulse md:grid-cols-[auto_minmax(0,1fr)]"
        >
          <div className="aspect-4/5 w-full rounded-panel bg-white/10 md:aspect-2/3 md:h-[min(78vh,50rem)] md:w-auto" />
          <div className="grid gap-5">
            <div className="h-[clamp(3rem,8vw,8.5rem)] w-4/5 rounded-art bg-white/10" />
            <div className="h-24 max-w-[54ch] rounded-art bg-white/10" />
            <div className="h-14 w-52 rounded-button bg-white/10" />
          </div>
        </div>
      </main>
    </FilmColours>
  )
}
