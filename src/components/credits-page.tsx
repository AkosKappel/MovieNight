import { Link } from '@tanstack/react-router'

import { type Key, keyOf } from '@/library/types'
import { m } from '@/paraglide/messages.js'
import type { Credits } from '@/server/tmdb/extras'
import type { Credit } from '@/server/tmdb/shared'
import { SeenWith } from './known'
import { Portrait } from './portrait'
import { Subpage } from './subpage'
import { TitleLink, travel } from './title-link'
import { sectionHeading, textLink } from './title-sections'

export function CreditsPage({ title }: { title: Credits }) {
  return (
    <Subpage
      poster={title.poster}
      heading={m.credits_title()}
      back={
        <TitleLink title={title} className={textLink}>
          {title.title}
        </TitleLink>
      }
    >
      {title.cast.length === 0 && title.crew.length === 0 && (
        <p className="gutter text-xl">{m.credits_empty()}</p>
      )}
      {title.cast.length > 0 && (
        <section aria-labelledby="cast" className="grid gap-6 gutter">
          <h2 id="cast" className={sectionHeading}>
            {m.cast()}
          </h2>
          <People people={title.cast} of={keyOf(title)} wide />
        </section>
      )}
      <div className="grid gap-x-10 gap-y-12 gutter lg:grid-cols-2">
        {title.crew.map((department) => (
          <section
            key={department.name}
            aria-label={department.name}
            className="grid content-start gap-5"
          >
            <h2 className="text-[clamp(1.5rem,2.6vw,2.25rem)]">
              {department.name}
            </h2>
            <People people={department.people} of={keyOf(title)} />
          </section>
        ))}
      </div>
    </Subpage>
  )
}

function People({
  people,
  of,
  wide = false,
}: {
  people: Credit[]
  of: Key
  wide?: boolean
}) {
  return (
    <ul
      className={`grid gap-x-6 gap-y-3 sm:grid-cols-2 ${wide ? 'lg:grid-cols-3 xl:grid-cols-4' : ''}`}
    >
      {people.map((person) => (
        <li key={person.id}>
          <Link
            to="/person/$id"
            params={{ id: person.id }}
            onClick={travel(`person-${person.id}`)}
            className="group flex items-center gap-4 rounded-2xl leading-tight"
          >
            <Portrait
              name={person.name}
              photo={person.photo}
              sizes="4.5rem"
              className="h-20 w-16 shrink-0 rounded-2xl"
            />
            <span className="min-w-0">
              <span className="block font-bold decoration-2 underline-offset-4 group-hover:underline">
                {person.name}
              </span>
              {person.role && (
                <span className="line-clamp-2 text-white/80">
                  {person.role}
                </span>
              )}
              <SeenWith person={person.id} except={of} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
