import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { Galleries } from '@/components/gallery'
import { Subpage } from '@/components/subpage'
import { Fact, factLink } from '@/components/title-page'
import { Cast, textLink } from '@/components/title-sections'
import { EpisodesSeen } from '@/components/your-title'
import { formatDate, formatRating, formatRuntime } from '@/lib/format'
import { pageHead } from '@/lib/head'
import { useNow } from '@/lib/use-now'
import { today } from '@/library/library'
import { m } from '@/paraglide/messages.js'
import { getEpisode } from '@/server/titles.functions'

export const Route = createFileRoute('/tv/$id/season/$number/episode/$episode')(
  {
    params: {
      parse: ({ episode }) => ({ episode: Number(episode) }),
      stringify: ({ episode }) => ({ episode: String(episode) }),
    },
    loader: ({ params: { id, number, episode } }) => {
      if (!Number.isSafeInteger(episode) || episode < 1) throw notFound()
      return getEpisode({ data: { show: id, season: number, number: episode } })
    },
    head: ({ loaderData, params }) =>
      loaderData
        ? pageHead(`${loaderData.show.title}: ${loaderData.name}`, {
            path: `/tv/${params.id}/season/${params.number}/episode/${params.episode}`,
            text: loaderData.overview,
            image: loaderData.still,
          })
        : {},
    component: EpisodePage,
  },
)

function EpisodePage() {
  const episode = Route.useLoaderData()
  const { show, season } = episode
  const now = useNow()
  return (
    <Subpage
      poster={season.poster}
      heading={episode.name}
      back={
        <p className="flex flex-wrap gap-x-5">
          <Link to="/tv/$id" params={{ id: show.id }} className={textLink}>
            {show.title}
          </Link>
          <Link
            to="/tv/$id/season/$number"
            params={{ id: show.id, number: season.number }}
            className={textLink}
          >
            {season.name}
          </Link>
        </p>
      }
      intro={
        <p className="mt-4 text-lg">
          {m.episode_heading({
            season: season.number,
            episode: episode.number,
          })}
        </p>
      }
    >
      <div className="grid gap-8 gutter">
        <p className="max-w-[60ch] text-[clamp(1.125rem,1.6vw,1.375rem)] leading-[1.42] text-pretty">
          {episode.overview ?? m.episode_no_overview()}
        </p>
        <dl className="flex flex-wrap gap-x-9 gap-y-4">
          <Fact label={m.episode_date()}>
            {episode.date ? formatDate(episode.date) : m.no_date()}
          </Fact>
          {episode.runtime && (
            <Fact label={m.fact_length()}>
              {formatRuntime(episode.runtime)}
            </Fact>
          )}
          {episode.rating && (
            <Fact label={m.fact_rated_by({ count: episode.votes })}>
              {m.fact_rating({ rating: formatRating(episode.rating) })}
            </Fact>
          )}
          {episode.crew.slice(0, 3).map((person) => (
            <Fact key={person.id} label={person.role ?? m.dept_crew()}>
              <Link
                to="/person/$id"
                params={{ id: person.id }}
                className={factLink}
              >
                {person.name}
              </Link>
            </Fact>
          ))}
        </dl>
        <nav
          aria-label={m.fact_episodes()}
          className="flex flex-wrap gap-2 empty:hidden"
        >
          <Neighbour number={episode.previous}>
            {m.episode_previous()}
          </Neighbour>
          <Neighbour number={episode.next}>{m.episode_next()}</Neighbour>
          <EpisodesSeen
            show={show}
            season={season.number}
            episodes={
              now && episode.date && episode.date <= today()
                ? [episode.number]
                : []
            }
          />
        </nav>
      </div>
      <Galleries
        label={m.media_viewer({ title: episode.name })}
        groups={[
          {
            heading: m.media_images(),
            alt: (number) => m.media_still_alt({ number }),
            pictures: episode.stills,
            wide: true,
          },
        ]}
      />
      <Cast heading={m.episode_guests()} id="guests" cast={episode.guests} />
      <Cast cast={episode.cast} />
    </Subpage>
  )
}

function Neighbour({
  number,
  children,
}: {
  number: number | null
  children: ReactNode
}) {
  if (!number) return null
  return (
    <Link
      from={Route.fullPath}
      to="."
      params={(current) => ({ ...current, episode: number })}
      className="flex min-h-12 items-center rounded-button bg-film px-5 font-bold text-film-ink"
    >
      {children}
    </Link>
  )
}
