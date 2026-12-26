import { createFileRoute, Link } from '@tanstack/react-router'

import { AlarmClock } from 'lucide-react'
import { FilmColours } from '@/components/film-colours'
import { SeenMark, SeenProgress, useSeenFilms } from '@/components/known'
import { Poster } from '@/components/poster'
import { Subpage } from '@/components/subpage'
import { TitleLink } from '@/components/title-link'
import { pageHead } from '@/lib/head'
import { m } from '@/paraglide/messages.js'
import { getCollection } from '@/server/titles.functions'

export const Route = createFileRoute('/collection/$id/')({
  loader: ({ params: { id } }) => getCollection({ data: id }),
  head: ({ loaderData }) =>
    loaderData
      ? pageHead(loaderData.name, {
          path: `/collection/${loaderData.id}`,
          text: loaderData.overview,
        })
      : {},
  component: CollectionPage,
})

function CollectionPage() {
  const { id, name, overview, poster, films } = Route.useLoaderData()
  const progress = useSeenFilms(films)
  return (
    <Subpage
      poster={poster}
      heading={name}
      intro={
        <div className="mt-5 grid gap-5">
          <p className="max-w-[60ch] text-lg text-pretty">
            {overview ?? m.count_films({ count: films.length })}
          </p>
          {progress && <SeenProgress {...progress} />}
          {films.length > 1 && (
            <Link
              to="/collection/$id/marathon"
              params={{ id }}
              className="flex min-h-14 items-center gap-2.5 justify-self-start rounded-button bg-film-ink px-6 font-bold text-film"
            >
              <AlarmClock />
              {m.marathon_open()}
            </Link>
          )}
        </div>
      }
    >
      <ol className="grid gap-3 gutter lg:grid-cols-2">
        {films.map((film) => (
          <li key={film.id}>
            <TitleLink
              title={film}
              className="group block h-full rounded-panel"
            >
              <FilmColours
                poster={film.poster}
                className="grid h-full grid-cols-[minmax(6.5rem,2fr)_5fr] items-end gap-x-5 rounded-panel p-3 duration-200 ease-settle group-hover:-translate-y-1 motion-safe:transition-transform"
              >
                <Poster
                  poster={film.poster}
                  sizes="(min-width: 1024px) 14vw, 28vw"
                  className="aspect-2/3 w-full self-start rounded-art"
                />
                <div className="py-2 pr-3">
                  <p className="text-2xl font-bold tracking-tight">
                    {film.year ?? m.no_date()}
                  </p>
                  <h2 className="mt-1 text-[clamp(1.6rem,3vw,2.75rem)] [overflow-wrap:anywhere]">
                    {film.title}
                    <SeenMark title={film} />
                  </h2>
                  {film.overview && (
                    <p className="mt-3 line-clamp-3 sm:line-clamp-4">
                      {film.overview}
                    </p>
                  )}
                </div>
              </FilmColours>
            </TitleLink>
          </li>
        ))}
      </ol>
    </Subpage>
  )
}
