import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import type { SubjectType } from '@/lib/browse'
import {
  capitalize,
  formatDate,
  formatRuntime,
  intlLocale,
  languageName,
  regionName,
} from '@/lib/format'
import { m } from '@/paraglide/messages.js'
import type { ReleaseType } from '@/server/tmdb/film'
import type { ExternalLink, Service } from '@/server/tmdb/shared'
import type { AnyTitle } from './title-page'
import { sectionHeading, textLink } from './title-sections'

const statuses: Record<string, () => string> = {
  Released: m.status_released,
  Planned: m.status_planned,
  Rumored: m.status_rumored,
  'In Production': m.status_in_production,
  'Post Production': m.status_post_production,
  Canceled: m.status_canceled,
  'Returning Series': m.status_returning,
  Ended: m.status_ended,
  Pilot: m.status_pilot,
}

const releaseNames: Record<ReleaseType, () => string> = {
  cinema: m.release_cinema,
  digital: m.release_digital,
  physical: m.release_physical,
  tv: m.release_tv,
}

const formatMoney = (dollars: number) =>
  dollars.toLocaleString(intlLocale(), {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  })

const STUDIOS_SHOWN = 6

/** Everything else TMDB knows, below what most people came for. */
export function TitleDetails({ title }: { title: AnyTitle }) {
  const { details, kind } = title
  const to = kind === 'film' ? '/films' : '/tv'
  return (
    <section aria-labelledby="details" className="grid gap-8 gutter">
      <h2 id="details" className={sectionHeading}>
        {m.details()}
      </h2>
      <dl className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-x-10 gap-y-7">
        {details.originalTitle && (
          <Detail label={m.detail_original_title()}>
            <span lang={details.language}>{details.originalTitle}</span>
          </Detail>
        )}
        {details.status && (
          <Detail label={m.detail_status()}>
            {statuses[details.status]?.() ?? details.status}
          </Detail>
        )}
        <Detail label={m.detail_language()}>
          <Link
            to={to}
            search={{ language: details.language }}
            className={detailLink}
          >
            {capitalize(languageName(details.language))}
          </Link>
        </Detail>
        {details.countries.length > 0 && (
          <Detail
            label={m.detail_countries({ count: details.countries.length })}
          >
            <Commas>
              {details.countries.map((country) => (
                <Link
                  key={country}
                  to={to}
                  search={{ country }}
                  className={detailLink}
                >
                  {regionName(country)}
                </Link>
              ))}
            </Commas>
          </Detail>
        )}
        {title.kind === 'film' ? (
          <FilmDetails film={title} />
        ) : (
          <>
            {title.runtime && title.episodes && title.episodes > 1 && (
              <Detail label={m.detail_whole_show()}>
                {formatRuntime(
                  Math.round((title.runtime * title.episodes) / 60) * 60,
                )}
              </Detail>
            )}
            {title.networks.length > 0 && (
              <Detail
                label={m.detail_networks({ count: title.networks.length })}
              >
                <Subjects type="network" to="/tv" entries={title.networks} />
              </Detail>
            )}
          </>
        )}
        {details.studios.length > 0 && (
          <Detail label={m.detail_studios({ count: details.studios.length })}>
            <Subjects
              type="studio"
              to={to}
              entries={details.studios.slice(0, STUDIOS_SHOWN)}
            />
          </Detail>
        )}
      </dl>
      {details.keywords.length > 0 && (
        <div className="grid gap-3">
          <h3 className="text-2xl">{m.detail_themes()}</h3>
          {/* TMDB has them in English only. */}
          <ul lang="en" className="flex flex-wrap gap-2">
            {details.keywords.map(({ id, name }) => (
              <li key={id}>
                <Link
                  to={to}
                  search={{ keyword: id }}
                  className="flex min-h-11 items-center rounded-2xl bg-white/12 px-4 font-bold hover:bg-white/22"
                >
                  {name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-6">
        <Link
          to={kind === 'film' ? '/film/$id/reviews' : '/tv/$id/reviews'}
          params={{ id: title.id }}
          className={textLink}
        >
          {m.reviews_read()}
        </Link>
        <ExternalLinks links={details.links}>
          <a
            className={textLink}
            href={`https://www.themoviedb.org/${kind === 'film' ? 'movie' : 'tv'}/${title.id}`}
          >
            TMDB
          </a>
          {kind === 'film' && (
            <a
              className={textLink}
              href={`https://letterboxd.com/tmdb/${title.id}`}
            >
              Letterboxd
            </a>
          )}
        </ExternalLinks>
      </div>
    </section>
  )
}

function FilmDetails({ film }: { film: Extract<AnyTitle, { kind: 'film' }> }) {
  return (
    <>
      {film.releases.length === 0 && film.released && (
        <Detail label={m.detail_first_release()}>
          {formatDate(film.released)}
        </Detail>
      )}
      {film.releases.map(({ type, date }) => (
        <Detail key={type} label={releaseNames[type]()}>
          {formatDate(date)}
        </Detail>
      ))}
      {film.budget && (
        <Detail label={m.detail_budget()}>{formatMoney(film.budget)}</Detail>
      )}
      {film.revenue && (
        <Detail label={m.detail_revenue()}>{formatMoney(film.revenue)}</Detail>
      )}
    </>
  )
}

export function ExternalLinks({
  links,
  children,
}: {
  links: ExternalLink[]
  children?: ReactNode
}) {
  return (
    <>
      {links.map(({ name, url }) => (
        <a key={url} href={url} className={textLink}>
          {name ?? m.detail_official_site()}
        </a>
      ))}
      {children}
    </>
  )
}

const detailLink =
  'underline decoration-2 decoration-current/40 underline-offset-4 hover:decoration-current'

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-white/80">{label}</dt>
      <dd className="text-xl leading-snug font-bold tracking-tight">
        {children}
      </dd>
    </div>
  )
}

function Commas({ children }: { children: ReactNode[] }) {
  return children.map((child, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: the list never changes its order
    <span key={i}>
      {i > 0 && ', '}
      {child}
    </span>
  ))
}

function Subjects({
  type,
  to,
  entries,
}: {
  type: SubjectType
  to: '/films' | '/tv'
  entries: Service[]
}) {
  return (
    <Commas>
      {entries.map(({ id, name }) => (
        <Link key={id} to={to} search={{ [type]: id }} className={detailLink}>
          {name}
        </Link>
      ))}
    </Commas>
  )
}
