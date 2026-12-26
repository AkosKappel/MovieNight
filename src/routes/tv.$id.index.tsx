import { createFileRoute, Link } from '@tanstack/react-router'

import { FilmColours } from '@/components/film-colours'
import { Poster } from '@/components/poster'
import { cardGrid, cardSizes } from '@/components/title-link'
import { Fact, TitlePage } from '@/components/title-page'
import { TitlePending } from '@/components/title-pending'
import { sectionHeading } from '@/components/title-sections'
import { ShowProgress } from '@/components/your-title'
import { formatDate } from '@/lib/format'
import { titleHead } from '@/lib/title-head'
import { m } from '@/paraglide/messages.js'
import { getShow } from '@/server/titles.functions'
import type { Show } from '@/server/tmdb/show'

export const Route = createFileRoute('/tv/$id/')({
  loader: ({ params: { id } }) => getShow({ data: id }),
  head: ({ loaderData }) => (loaderData ? titleHead(loaderData.title) : {}),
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
            <Fact
              label={
                show.inProduction ? m.fact_running_since() : m.fact_years()
              }
            >
              {show.endYear && show.endYear !== show.year
                ? m.fact_years_value({ from: show.year, to: show.endYear })
                : show.year}
            </Fact>
          )}
          {show.episodes && (
            <Fact label={m.fact_episodes()}>{show.episodes}</Fact>
          )}
          {next && (
            <Fact
              label={m.fact_next_episode({
                season: next.season,
                episode: next.number,
              })}
            >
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
        {m.seasons()}
      </h2>
      <ShowProgress show={show} />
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
                    {m.count_episodes({ count: season.episodes })}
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
