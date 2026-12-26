import type { ReactNode } from 'react'

import { FilmColours } from './film-colours'
import { Poster } from './poster'
import { SiteFooter } from './site-footer'
import { SiteHeader } from './site-header'

/** A page that belongs to a title: its colours, a small poster and a way back. */
export function Subpage({
  poster,
  back,
  heading,
  intro,
  children,
}: {
  poster: string | null
  back?: ReactNode
  heading: string
  intro?: ReactNode
  children: ReactNode
}) {
  return (
    <FilmColours page poster={poster} className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main
        id="main"
        tabIndex={-1}
        className="flex flex-1 flex-col outline-none"
      >
        <div className="flex items-end gap-[clamp(1rem,3vw,2.5rem)] gutter pt-4 pb-[clamp(1.5rem,4vw,3rem)]">
          {poster && (
            <Poster
              poster={poster}
              sizes="(min-width: 640px) 13rem, 28vw"
              eager
              className="aspect-2/3 w-[clamp(5.5rem,16vw,13rem)] shrink-0 rounded-art"
            />
          )}
          <div className="min-w-0">
            {back}
            <h1 className="text-[clamp(2.25rem,7vw,6.5rem)] leading-[0.9] tracking-[-0.05em] [overflow-wrap:anywhere]">
              {heading}
            </h1>
            {intro}
          </div>
        </div>
        <div className="grid flex-1 content-start gap-[clamp(3rem,6vw,5rem)] rounded-t-panel bg-film-deep pt-[clamp(2rem,5vw,4rem)] pb-12 text-white">
          {children}
        </div>
      </main>
      <div className="bg-film-deep text-white">
        <SiteFooter />
      </div>
    </FilmColours>
  )
}
