import { Link } from '@tanstack/react-router'

import { type Festival, festivalFilters } from '@/lib/festival'
import { m } from '@/paraglide/messages.js'
import type { ListedTitle } from '@/server/tmdb/shared'
import { Drift, FestivalScene, festivalColours } from './festival-art'
import { FilmColours } from './film-colours'
import { Scroller } from './scroller'
import { StripCard } from './title-link'
import { textLink } from './title-sections'

const texts: Record<Festival, [heading: () => string, text: () => string]> = {
  christmas: [m.festival_christmas, m.festival_christmas_text],
  newyear: [m.festival_newyear, m.festival_newyear_text],
  valentine: [m.festival_valentine, m.festival_valentine_text],
  easter: [m.festival_easter, m.festival_easter_text],
  halloween: [m.festival_halloween, m.festival_halloween_text],
}

/** The season's films on the home page. The settings can hide it (`festive`). */
export function FestivalPanel({
  festival,
  titles,
}: {
  festival: Festival
  titles: ListedTitle[]
}) {
  const [heading, text] = texts[festival]
  return (
    <section
      aria-labelledby="festival"
      className="festive px-4 [--gutter:clamp(1.25rem,2.4vw,2.5rem)] lg:mx-auto lg:w-full lg:max-w-[112rem] lg:px-2.5"
    >
      <FilmColours
        colours={festivalColours[festival]}
        poster={null}
        className="relative isolate grid grid-cols-1 gap-7 overflow-hidden rounded-panel pb-8"
      >
        <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
          <div className="relative z-10 grid content-center justify-items-start gap-4 gutter pt-7 lg:py-10">
            <h2
              id="festival"
              className="text-[clamp(2.75rem,6.5vw,6.5rem)] leading-[0.88] tracking-[-0.055em]"
            >
              {heading()}
            </h2>
            <p className="max-w-[34ch] text-[clamp(1.125rem,1.6vw,1.375rem)] leading-snug text-pretty">
              {text()}
            </p>
            <Link
              to="/films"
              search={festivalFilters[festival]}
              className={textLink}
            >
              {m.festival_all()}
            </Link>
          </div>
          <div className="h-52 max-lg:order-first sm:h-72 lg:h-auto lg:min-h-96">
            <FestivalScene festival={festival} />
          </div>
        </div>
        <Drift festival={festival} />
        <div className="relative">
          <Scroller label={heading()}>
            {titles.map((title) => (
              <StripCard key={title.id} title={title} />
            ))}
          </Scroller>
        </div>
      </FilmColours>
    </section>
  )
}
