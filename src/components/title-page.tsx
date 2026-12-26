import { Link } from '@tanstack/react-router'
import { type ReactNode, useRef } from 'react'

import { genres } from '@/lib/browse'
import { formatEnd, formatRating, formatRuntime } from '@/lib/format'
import { useNow } from '@/lib/use-now'
import { m } from '@/paraglide/messages.js'
import type { Film } from '@/server/tmdb/film'
import type { Show } from '@/server/tmdb/show'
import { FilmColours } from './film-colours'
import { LightsDown } from './lights-down'
import { Poster } from './poster'
import { SiteFooter } from './site-footer'
import { SiteHeader } from './site-header'
import { TitleDetails } from './title-details'
import { Cast, SimilarTitles, textLink, WhereToWatch } from './title-sections'
import { VideoTile } from './video-tile'
import { YourTitle } from './your-title'

export type AnyTitle = Film | Show

/** The page of a film or show. `facts` and `children` hold what only one of them has. */
export function TitlePage({
  title,
  region,
  services,
  facts,
  children,
}: {
  title: AnyTitle
  region: string
  /** The visitor's own streaming services. */
  services: number[]
  facts?: ReactNode
  children?: ReactNode
}) {
  const lightsDown = useRef<HTMLDialogElement>(null)
  const isFilm = title.kind === 'film'
  const params = { id: title.id }
  const hasMedia = title.trailerKey || title.backdrop
  return (
    <FilmColours poster={title.poster} className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <div
          className={`grid items-end gap-x-[clamp(1.5rem,4vw,4rem)] gap-y-7 gutter ${title.poster ? 'md:grid-cols-[auto_minmax(0,1fr)]' : 'pt-[18vh]'}`}
        >
          {title.poster && (
            <Poster
              poster={title.poster}
              sizes="(min-width: 768px) 45vw, 90vw"
              eager
              transitionId={`${title.kind}-${title.id}`}
              className="aspect-4/5 w-full rounded-panel md:aspect-2/3 md:h-[min(78vh,50rem)] md:w-auto md:max-w-[44vw]"
            />
          )}
          <div>
            <h1 className="text-[clamp(3rem,8vw,8.5rem)] leading-[0.88] tracking-[-0.055em] [overflow-wrap:anywhere] hyphens-auto">
              {title.title}
            </h1>
            {title.tagline && (
              <p className="mt-6 max-w-[34ch] text-[clamp(1.375rem,2.4vw,2.125rem)] leading-[1.15] font-bold tracking-[-0.025em] text-balance">
                {title.tagline}
              </p>
            )}
            <p className="mt-6 max-w-[54ch] text-[clamp(1.125rem,1.6vw,1.375rem)] leading-[1.42] text-pretty">
              {title.overview ??
                (isFilm
                  ? m.title_no_overview_film()
                  : m.title_no_overview_show())}
            </p>
            <YourTitle
              title={title}
              seasons={title.kind === 'tv' ? title.seasons : undefined}
            >
              <button
                type="button"
                onClick={() => lightsDown.current?.showModal()}
                className="min-h-14 rounded-button bg-film-ink px-7 font-bold text-film duration-150 hover:scale-103 active:scale-97 motion-safe:transition-transform"
              >
                {m.title_watch_tonight()}
              </button>
            </YourTitle>
          </div>
        </div>
        <dl className="flex flex-wrap gap-x-9 gap-y-4 gutter py-9">
          <Runtime title={title} />
          {facts}
          {title.genres.length > 0 && (
            <Fact
              label={title.genres.length > 1 ? m.fact_genres() : m.fact_genre()}
            >
              {title.genres.slice(0, 3).map((genre, i) => (
                <span key={genre.id}>
                  {i > 0 && ', '}
                  <Link
                    to={isFilm ? '/films' : '/tv'}
                    search={{ genre: genre.id }}
                    className={factLink}
                  >
                    {genres[title.kind][genre.id]?.() ?? genre.name}
                  </Link>
                </span>
              ))}
            </Fact>
          )}
          {title.rating && (
            <Fact label={m.fact_rated_by({ count: title.votes })}>
              {m.fact_rating({ rating: formatRating(title.rating) })}
            </Fact>
          )}
          {title.certification && (
            <Fact label={m.fact_certification()}>{title.certification}</Fact>
          )}
          {title.crew.slice(0, 3).map((person) => (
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
        <div className="grid gap-[clamp(3rem,6vw,5rem)] rounded-t-panel bg-film-deep pt-[clamp(2rem,5vw,4rem)] pb-12 text-white">
          <div
            className={`grid gap-x-[clamp(1.5rem,5vw,5rem)] gap-y-12 gutter ${title.trailerKey ? 'lg:grid-cols-[3fr_2fr]' : ''}`}
          >
            {title.trailerKey && (
              <div>
                <VideoTile
                  videoKey={title.trailerKey}
                  title={m.title_trailer({ title: title.title })}
                  image={title.backdrop}
                />
                <MediaLink kind={title.kind} params={params} />
              </div>
            )}
            <div>
              <WhereToWatch
                availability={title.availability}
                region={region}
                mine={services}
              />
              {hasMedia && !title.trailerKey && (
                <MediaLink kind={title.kind} params={params} />
              )}
            </div>
          </div>
          {children}
          <Cast
            cast={title.cast}
            more={
              <Link
                to={isFilm ? '/film/$id/credits' : '/tv/$id/credits'}
                params={params}
                className={textLink}
              >
                {m.title_full_credits()}
              </Link>
            }
          />
          <TitleDetails title={title} />
          <SimilarTitles
            titles={title.similar}
            more={
              isFilm && (
                <Link
                  to="/tonight"
                  search={{ plan: 'double', first: title.id }}
                  className={textLink}
                >
                  {m.double_with_this()}
                </Link>
              )
            }
          />
        </div>
      </main>
      <div className="bg-film-deep text-white">
        <SiteFooter />
      </div>
      <LightsDown film={title} ref={lightsDown} />
    </FilmColours>
  )
}

function MediaLink({
  kind,
  params,
}: {
  kind: AnyTitle['kind']
  params: { id: number }
}) {
  return (
    <Link
      to={kind === 'film' ? '/film/$id/images' : '/tv/$id/images'}
      params={params}
      className={`mt-3 ${textLink}`}
    >
      {m.title_all_media()}
    </Link>
  )
}

function Runtime({ title }: { title: AnyTitle }) {
  const now = useNow()
  if (!title.runtime) return null
  const isFilm = title.kind === 'film'
  return (
    <>
      <Fact label={isFilm ? m.fact_ends_film() : m.fact_ends_episode()}>
        {/* Filled in by the browser; the space is kept until then. */}
        <span className="inline-block min-w-[2.6em]">
          {now ? formatEnd(now, title.runtime) : '\u00a0'}
        </span>
      </Fact>
      <Fact label={isFilm ? m.fact_length() : m.fact_episode_length()}>
        {formatRuntime(title.runtime)}
      </Fact>
    </>
  )
}

export const factLink =
  'underline decoration-2 decoration-current/40 underline-offset-[0.18em] hover:decoration-current'

export function Fact({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className="text-[clamp(1.6rem,2.5vw,2.3rem)] leading-tight font-bold tracking-[-0.035em]">
        {children}
      </dd>
    </div>
  )
}

/** The shape of the page, in neutral colours, when TMDB takes longer. */
export function TitlePending() {
  return (
    <FilmColours poster={null} className="min-h-dvh">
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
