import { createFileRoute, Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { Subpage } from '@/components/subpage'
import { textLink } from '@/components/title-sections'
import { EpisodesSeen } from '@/components/your-title'
import { formatDate, formatRating, formatRuntime } from '@/lib/format'
import { pageHead } from '@/lib/head'
import { imageSet, imageUrl } from '@/lib/image'
import { useNow } from '@/lib/use-now'
import { today } from '@/library/library'
import { m } from '@/paraglide/messages.js'
import { getSeason } from '@/server/titles.functions'
import type { Season } from '@/server/tmdb/show'

export const Route = createFileRoute('/tv/$id/season/$number/')({
  loader: ({ params: { id, number } }) =>
    getSeason({ data: { show: id, number } }),
  head: ({ loaderData }) =>
    loaderData
      ? pageHead(`${loaderData.show.title}: ${loaderData.name}`, {
          path: `/tv/${loaderData.show.id}/season/${loaderData.number}`,
          text: loaderData.overview,
        })
      : {},
  component: SeasonPage,
})

function SeasonPage() {
  const season = Route.useLoaderData()
  const { show } = season
  const now = useNow()
  const aired = season.episodes
    .filter(({ date }) => now && date && date <= today())
    .map((episode) => episode.number)
  return (
    <Subpage
      poster={season.poster}
      heading={season.name}
      back={
        <Link to="/tv/$id" params={{ id: show.id }} className={textLink}>
          {show.title}
        </Link>
      }
      intro={
        <>
          <p className="mt-4 text-lg">
            {m.count_episodes({ count: season.episodes.length })}
            {season.year && `, ${season.year}`}
          </p>
          {season.overview && (
            <p className="mt-2 hidden max-w-[60ch] text-lg text-pretty md:block">
              {season.overview}
            </p>
          )}
        </>
      }
    >
      {show.seasons.length > 1 && (
        <nav aria-label={m.seasons()} className="flex flex-wrap gap-2 gutter">
          {show.seasons.map(({ number, name }) => (
            <Link
              key={number}
              to="/tv/$id/season/$number"
              params={{ id: show.id, number }}
              aria-label={name}
              className="grid min-h-12 min-w-12 place-items-center rounded-button bg-white/12 px-4 font-bold hover:bg-white/22 aria-[current=page]:bg-film aria-[current=page]:text-film-ink"
            >
              {number || m.season_specials()}
            </Link>
          ))}
        </nav>
      )}
      <div className="-mt-8 -mb-6 gutter empty:hidden">
        <EpisodesSeen show={show} season={season.number} episodes={aired} all />
      </div>
      {season.episodes.length === 0 ? (
        <p className="gutter text-xl">{m.season_empty()}</p>
      ) : (
        <ol className="grid gap-x-10 gap-y-9 gutter xl:grid-cols-2">
          {season.episodes.map((episode) => (
            <Episode
              key={episode.id}
              episode={episode}
              seen={
                <EpisodesSeen
                  show={show}
                  season={season.number}
                  episodes={aired.filter((one) => one === episode.number)}
                />
              }
              params={{
                id: show.id,
                number: season.number,
                episode: episode.number,
              }}
            />
          ))}
        </ol>
      )}
    </Subpage>
  )
}

function Episode({
  episode,
  seen,
  params,
}: {
  episode: Season['episodes'][number]
  seen: ReactNode
  params: { id: number; number: number; episode: number }
}) {
  const facts = [
    episode.date ? formatDate(episode.date) : m.no_date(),
    episode.runtime && formatRuntime(episode.runtime),
    episode.rating && m.rated_value({ rating: formatRating(episode.rating) }),
  ].filter(Boolean)
  return (
    <li className="grid content-start gap-x-6 gap-y-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      {episode.still ? (
        <img
          src={imageUrl(episode.still, 'w300')}
          srcSet={imageSet(episode.still, ['w185', 'w300'])}
          sizes="(min-width: 1280px) 19vw, (min-width: 640px) 38vw, 92vw"
          alt=""
          loading="lazy"
          width={300}
          height={169}
          className="aspect-video w-full rounded-art object-cover"
        />
      ) : (
        <div
          aria-hidden="true"
          className="grid aspect-video w-full place-items-center rounded-art bg-film text-7xl font-bold tracking-tighter text-film-ink"
        >
          {episode.number}
        </div>
      )}
      <div>
        <h2 className="text-[1.6rem]">
          <Link
            to="/tv/$id/season/$number/episode/$episode"
            params={params}
            className="decoration-2 underline-offset-4 hover:underline"
          >
            {episode.number}. {episode.name}
          </Link>
        </h2>
        <p className="mt-2 text-white/80">{facts.join(', ')}</p>
        {episode.overview && (
          <p className="mt-2 max-w-[60ch] text-pretty">{episode.overview}</p>
        )}
        <div className="mt-3 empty:hidden">{seen}</div>
      </div>
    </li>
  )
}
