import { createFileRoute, Link, notFound } from '@tanstack/react-router'

import { Subpage } from '@/components/subpage'
import { textLink } from '@/components/title-sections'
import { formatDate, formatRating, formatRuntime } from '@/lib/format'
import { pageHead } from '@/lib/head'
import { imageSet, imageUrl } from '@/lib/image'
import { m } from '@/paraglide/messages.js'
import { getSeason } from '@/server/titles.functions'
import type { Season } from '@/server/tmdb/show'

export const Route = createFileRoute('/tv/$id/season/$number')({
  params: {
    parse: ({ number }) => ({ number: Number(number) }),
    stringify: ({ number }) => ({ number: String(number) }),
  },
  loader: ({ params: { id, number } }) => {
    if (!Number.isSafeInteger(number) || number < 0) throw notFound()
    return getSeason({ data: { show: id, number } })
  },
  head: ({ loaderData }) =>
    loaderData
      ? pageHead(`${loaderData.show.title}: ${loaderData.name}`, {
          text: loaderData.overview,
        })
      : {},
  component: SeasonPage,
})

function SeasonPage() {
  const season = Route.useLoaderData()
  const { show } = season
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
      {season.episodes.length === 0 ? (
        <p className="gutter text-xl">{m.season_empty()}</p>
      ) : (
        <ol className="grid gap-x-10 gap-y-9 gutter xl:grid-cols-2">
          {season.episodes.map((episode) => (
            <Episode key={episode.id} episode={episode} />
          ))}
        </ol>
      )}
    </Subpage>
  )
}

function Episode({ episode }: { episode: Season['episodes'][number] }) {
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
          {episode.number}. {episode.name}
        </h2>
        <p className="mt-2 text-white/80">{facts.join(', ')}</p>
        {episode.overview && (
          <p className="mt-2 max-w-[60ch] text-pretty">{episode.overview}</p>
        )}
      </div>
    </li>
  )
}
