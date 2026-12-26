import { createFileRoute, Link } from '@tanstack/react-router'

import { FilmColours } from '@/components/film-colours'
import { Poster } from '@/components/poster'
import { cardGrid, cardSizes } from '@/components/title-link'
import { Fact, TitlePage, TitlePending } from '@/components/title-page'
import { sectionHeading } from '@/components/title-sections'
import { formatDate, plural } from '@/lib/format'
import { pageHead, withYear } from '@/lib/head'
import { getShow } from '@/server/titles.functions'
import type { Show } from '@/server/tmdb/show'

export const Route = createFileRoute('/tv/$id/')({
  loader: ({ params: { id } }) => getShow({ data: id }),
  head: ({ loaderData }) =>
    loaderData
      ? pageHead(withYear(loaderData.title), {
          text: loaderData.title.overview,
          image: loaderData.title.backdrop,
        })
      : {},
  component: ShowPage,
  pendingComponent: TitlePending,
})

function ShowPage() {
  const { title: show, region, services } = Route.useLoaderData()
  const next = show.nextEpisode
  return (
    // A new show starts with closed dialogs.
    <TitlePage
      key={show.id}
      title={show}
      region={region}
      services={services}
      facts={
        <>
          {show.year && (
            <Fact label={show.inProduction ? 'Running since' : 'Years'}>
              {show.endYear && show.endYear !== show.year
                ? `${show.year} to ${show.endYear}`
                : show.year}
            </Fact>
          )}
          {show.episodes && <Fact label="Episodes">{show.episodes}</Fact>}
          {next && (
            <Fact label={`Next: season ${next.season}, episode ${next.number}`}>
              {formatDate(next.date)}
            </Fact>
          )}
        </>
      }
    >
      <Seasons show={show} />
    </TitlePage>
  )
}

function Seasons({ show }: { show: Show }) {
  if (show.seasons.length === 0) return null
  // Specials are season 0 and matter least.
  const seasons = show.seasons.toSorted(
    (a, b) => (a.number || 999) - (b.number || 999),
  )
  return (
    <section aria-labelledby="seasons" className="grid gap-6 gutter">
      <h2 id="seasons" className={sectionHeading}>
        Seasons
      </h2>
      <ul className={cardGrid}>
        {seasons.map((season) => (
          <li key={season.number}>
            <Link
              to="/tv/$id/season/$number"
              params={{ id: show.id, number: season.number }}
              className="group block h-full rounded-3xl"
            >
              <FilmColours
                poster={season.poster ?? show.poster}
                className="h-full rounded-3xl p-2 duration-200 ease-settle group-hover:-translate-y-1 motion-safe:transition-transform"
              >
                <Poster
                  poster={season.poster ?? show.poster}
                  sizes={cardSizes}
                  className="aspect-2/3 w-full rounded-2xl"
                />
                <div className="px-2 pt-3 pb-2">
                  <h3 className="text-[1.2rem]">{season.name}</h3>
                  <p className="mt-1 leading-tight">
                    {plural(season.episodes, 'episode')}
                    {season.year && `, ${season.year}`}
                  </p>
                </div>
              </FilmColours>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
