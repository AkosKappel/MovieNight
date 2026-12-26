import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { formatRegion } from '@/lib/format'
import { imageUrl } from '@/lib/image'
import type { Key } from '@/library/types'
import { m } from '@/paraglide/messages.js'
import type { Film } from '@/server/tmdb/film'
import type { Credit, ListedTitle, Service } from '@/server/tmdb/shared'
import { SeenWith } from './known'
import { Portrait } from './portrait'
import { Scroller } from './scroller'
import { cardGrid, cardSizes, TitleCard, travel } from './title-link'

export const sectionHeading = 'text-[clamp(2rem,4vw,3.5rem)]'
export const textLink =
  'inline-flex min-h-11 items-center font-bold underline decoration-2 underline-offset-4 hover:decoration-4'

export function Cast({
  cast,
  more,
  heading = m.cast(),
  id = 'cast',
  of,
}: {
  cast: Credit[]
  more?: ReactNode
  heading?: string
  id?: string
  /** The title they are in. */
  of?: Key
}) {
  if (cast.length === 0) return null
  return (
    <section aria-labelledby={id} className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gutter">
        <h2 id={id} className={sectionHeading}>
          {heading}
        </h2>
        {more}
      </div>
      <Scroller label={heading}>
        {cast.map((person) => (
          <li
            key={person.id}
            className="w-[clamp(8.25rem,13vw,11.5rem)] snap-start leading-tight"
          >
            <PersonLink person={person} of={of} />
          </li>
        ))}
      </Scroller>
    </section>
  )
}

/** Portrait, name and role, as a link to the person. */
export function PersonLink({ person, of }: { person: Credit; of?: Key }) {
  return (
    <Link
      to="/person/$id"
      params={{ id: person.id }}
      onClick={travel(`person-${person.id}`)}
      className="group block rounded-art"
    >
      <Portrait
        name={person.name}
        photo={person.photo}
        sizes="11.5rem"
        className="mb-3 aspect-4/5 w-full rounded-art"
      />
      <span className="block font-bold decoration-2 underline-offset-4 group-hover:underline">
        {person.name}
      </span>
      {person.role && <span className="block opacity-80">{person.role}</span>}
      <SeenWith person={person.id} except={of} />
    </Link>
  )
}

export function WhereToWatch({
  availability,
  region,
  mine,
}: {
  availability: Film['availability']
  region: string
  mine: number[]
}) {
  const place = formatRegion(region)
  const { stream = [], rent = [], buy = [] } = availability ?? {}
  return (
    <section aria-labelledby="where" className="grid content-start gap-6">
      <h2 id="where" className={sectionHeading}>
        {m.where_heading()}
      </h2>
      <dl className="grid gap-5">
        <Services
          label={m.where_stream({ place })}
          services={stream}
          mine={mine}
        >
          {m.where_none({ place })}
        </Services>
        {rent.length > 0 && <Services label={m.where_rent()} services={rent} />}
        {buy.length > 0 && <Services label={m.where_buy()} services={buy} />}
      </dl>
      <p className="text-sm text-white/80">
        {m.justwatch()}{' '}
        {availability && (
          <a
            href={availability.link}
            className="inline-block py-2 underline underline-offset-4"
          >
            {m.where_offers()}
          </a>
        )}
      </p>
      <Link to="/settings" className={`justify-self-start ${textLink}`}>
        {m.where_change()}
      </Link>
    </section>
  )
}

function Services({
  label,
  services,
  mine = [],
  children,
}: {
  label: string
  services: Service[]
  mine?: number[]
  children?: ReactNode
}) {
  return (
    <div className="grid gap-2">
      <dt className="text-white/80">{label}</dt>
      {services.length > 0 ? (
        <dd className="flex flex-wrap gap-2">
          {services.map((service) => (
            <span
              key={service.id}
              className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 font-bold ${mine.includes(service.id) ? 'bg-film text-film-ink' : 'bg-white/12'}`}
            >
              {service.logo && (
                <img
                  src={imageUrl(service.logo, 'w92')}
                  alt=""
                  loading="lazy"
                  className="-ml-2 size-9 rounded-lg"
                />
              )}
              {service.name}
              {mine.includes(service.id) && (
                <span className="font-medium">{m.where_yours()}</span>
              )}
            </span>
          ))}
        </dd>
      ) : (
        <dd className="text-xl">{children}</dd>
      )}
    </div>
  )
}

export function SimilarTitles({
  titles,
  more,
  children,
}: {
  titles: ListedTitle[]
  more?: ReactNode
  /** Between the heading and the titles. */
  children?: ReactNode
}) {
  if (titles.length === 0) return null
  return (
    <section aria-labelledby="similar" className="grid gap-6 gutter">
      <div className="flex flex-wrap items-end justify-between gap-x-8">
        <h2 id="similar" className={sectionHeading}>
          {m.similar_heading()}
        </h2>
        {more}
      </div>
      {children}
      <ul className={cardGrid}>
        {titles.map((title) => (
          <li key={title.id} className="reveal">
            <TitleCard title={title} sizes={cardSizes} />
          </li>
        ))}
      </ul>
    </section>
  )
}
