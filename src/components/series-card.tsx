import { Link } from '@tanstack/react-router'
import { Layers } from 'lucide-react'

import { FilmColours } from './film-colours'
import { Poster } from './poster'
import { cardSizes } from './title-link'

/** A film series, leading to its page or to its marathon. */
export function SeriesCard({
  series,
  marathon = false,
  note,
}: {
  series: { id: number; name: string; poster: string | null }
  marathon?: boolean
  note?: string
}) {
  return (
    <Link
      to={marathon ? '/collection/$id/marathon' : '/collection/$id'}
      params={{ id: series.id }}
      className="group block h-full rounded-3xl"
    >
      <FilmColours
        poster={series.poster}
        className="h-full rounded-3xl p-2 duration-200 ease-settle group-hover:-translate-y-1 motion-safe:transition-transform"
      >
        <Poster
          poster={series.poster}
          sizes={cardSizes}
          className="aspect-2/3 w-full rounded-2xl"
        />
        <div className="px-2 pt-3 pb-2">
          <h3 className="flex gap-2 text-[1.2rem] [overflow-wrap:anywhere]">
            <Layers />
            {series.name}
          </h3>
          {note && <p className="mt-1.5">{note}</p>}
        </div>
      </FilmColours>
    </Link>
  )
}
