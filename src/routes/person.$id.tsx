import { createFileRoute, Link } from '@tanstack/react-router'
import { EyeOff } from 'lucide-react'
import { useState } from 'react'

import { FilmColours } from '@/components/film-colours'
import { Galleries } from '@/components/gallery'
import { SeenMark, SeenProgress, useSeenFilms } from '@/components/known'
import { Portrait } from '@/components/portrait'
import { useShowAll } from '@/components/show-all'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { ExternalLinks } from '@/components/title-details'
import {
  cardGrid,
  cardSizes,
  TitleCard,
  TitleLink,
} from '@/components/title-link'
import { Fact } from '@/components/title-page'
import { sectionHeading, textLink } from '@/components/title-sections'
import { formatDate } from '@/lib/format'
import { pageHead } from '@/lib/head'
import { imageUrl } from '@/lib/image'
import { idParams, requireId } from '@/lib/params'
import { useNow } from '@/lib/use-now'
import { hasSeen } from '@/library/faces'
import { useLibrary } from '@/library/library'
import { keyOf } from '@/library/types'
import { m } from '@/paraglide/messages.js'
import { getPerson } from '@/server/titles.functions'
import type { Person } from '@/server/tmdb/person'

const CREDITS_SHOWN = 15
/** Longer biographies start folded. */
const LONG_BIOGRAPHY = 700

export const Route = createFileRoute('/person/$id')({
  params: idParams,
  beforeLoad: requireId,
  loader: ({ params: { id } }) => getPerson({ data: id }),
  head: ({ loaderData }) =>
    loaderData
      ? pageHead(loaderData.name, {
          path: `/person/${loaderData.id}`,
          text: loaderData.biography,
          data: {
            '@type': 'Person',
            name: loaderData.name,
            birthDate: loaderData.born ?? undefined,
            deathDate: loaderData.died ?? undefined,
            image: loaderData.photo
              ? imageUrl(loaderData.photo, 'h632')
              : undefined,
          },
        })
      : {},
  component: PersonPage,
})

function PersonPage() {
  const person = Route.useLoaderData()
  return (
    // People have no colours of their own; their best-known work lends them.
    <FilmColours
      page
      key={person.id}
      poster={person.knownFor[0]?.poster ?? null}
      className="flex min-h-dvh flex-col"
    >
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <div className="grid items-end gap-x-[clamp(1.5rem,4vw,4rem)] gap-y-7 gutter pt-2 md:grid-cols-[auto_minmax(0,1fr)]">
          {person.photo && (
            <Portrait
              name={person.name}
              photo={person.photo}
              sizes="(min-width: 768px) 30vw, 90vw"
              transitionId={`person-${person.id}`}
              className="aspect-4/5 w-full rounded-panel md:h-[min(62vh,36rem)] md:w-auto"
            />
          )}
          <div className={person.photo ? '' : 'pt-[12vh] md:col-span-2'}>
            <h1 className="text-[clamp(3rem,8vw,8.5rem)] leading-[0.88] tracking-[-0.055em] [overflow-wrap:anywhere]">
              {person.name}
            </h1>
            <dl className="mt-7 flex flex-wrap gap-x-9 gap-y-4">
              {person.department && (
                <Fact label={m.person_known_for()}>{person.department}</Fact>
              )}
              {person.born && (
                <Fact label={m.person_born()}>
                  <Born born={person.born} died={person.died} />
                </Fact>
              )}
              {person.died && (
                <Fact label={m.person_died()}>
                  {person.born
                    ? m.person_age_died({
                        date: formatDate(person.died),
                        count: ageAt(person.born, new Date(person.died)),
                      })
                    : formatDate(person.died)}
                </Fact>
              )}
              {person.birthplace && (
                <Fact label={m.person_birthplace()}>{person.birthplace}</Fact>
              )}
            </dl>
            <Link
              to="/compare"
              search={{ a: `person-${person.id}` }}
              className={`mt-4 ${textLink}`}
            >
              {m.compare_with()}
            </Link>
          </div>
        </div>
        <Biography text={person.biography} />
        <div className="grid gap-[clamp(3rem,6vw,5rem)] rounded-t-panel bg-film-deep pt-[clamp(2rem,5vw,4rem)] pb-12 text-white">
          {person.knownFor.length > 0 && (
            <section aria-labelledby="known-for" className="grid gap-6 gutter">
              <h2 id="known-for" className={sectionHeading}>
                {m.person_best_known()}
              </h2>
              <ul className={cardGrid}>
                {person.knownFor.map((title) => (
                  <li key={`${title.kind}${title.id}`}>
                    <TitleCard
                      title={title}
                      sizes={cardSizes}
                      note={title.role}
                    />
                  </li>
                ))}
              </ul>
            </section>
          )}
          {person.credits.map((group) => (
            <CreditList key={group.department} group={group} />
          ))}
          {person.photos.length > 1 && (
            <Galleries
              label={m.media_viewer({ title: person.name })}
              groups={[
                {
                  heading: m.person_photos(),
                  alt: (number) => m.person_photo_alt({ number }),
                  pictures: person.photos,
                },
              ]}
            />
          )}
          <About person={person} />
        </div>
      </main>
      <div className="bg-film-deep text-white">
        <SiteFooter />
      </div>
    </FilmColours>
  )
}

const ageAt = (born: string, day: Date) => {
  const birth = new Date(born)
  const hadBirthday =
    day.getMonth() > birth.getMonth() ||
    (day.getMonth() === birth.getMonth() && day.getDate() >= birth.getDate())
  return day.getFullYear() - birth.getFullYear() - (hadBirthday ? 0 : 1)
}

/** With the age, once the browser says what day it is. */
function Born({ born, died }: { born: string; died: string | null }) {
  const now = useNow()
  const date = formatDate(born)
  return now && !died
    ? m.person_age_born({ date, count: ageAt(born, now) })
    : date
}

function About({ person }: { person: Person }) {
  if (person.otherNames.length === 0 && person.links.length === 0) return null
  return (
    <section aria-label={m.details()} className="grid gap-3 gutter">
      {person.otherNames.length > 0 && (
        <>
          <h2 className="text-2xl">{m.person_other_names()}</h2>
          <p className="max-w-[80ch] text-pretty text-white/80">
            {person.otherNames.join(', ')}
          </p>
        </>
      )}
      <div className="flex flex-wrap gap-x-6">
        <ExternalLinks links={person.links}>
          <a
            className={textLink}
            href={`https://www.themoviedb.org/person/${person.id}`}
          >
            TMDB
          </a>
        </ExternalLinks>
      </div>
    </section>
  )
}

function Biography({ text }: { text: string | null }) {
  const isLong = (text?.length ?? 0) > LONG_BIOGRAPHY
  const [open, setOpen] = useState(!isLong)
  if (!text) return <div className="h-9" />
  return (
    <section aria-label={m.person_biography()} className="gutter py-9">
      <p
        className={`max-w-[68ch] text-[clamp(1.125rem,1.4vw,1.25rem)] leading-normal text-pretty whitespace-pre-line ${open ? '' : 'line-clamp-6'}`}
      >
        {text}
      </p>
      {isLong && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="mt-2 min-h-11 font-bold underline decoration-2 underline-offset-4"
        >
          {open ? m.show_less() : m.read_on()}
        </button>
      )}
    </section>
  )
}

function CreditList({ group }: { group: Person['credits'][number] }) {
  const { department, titles } = group
  const library = useLibrary()
  const progress = useSeenFilms(titles)
  const [unseen, setUnseen] = useState(false)
  const listed =
    unseen && library
      ? titles.filter((title) => !hasSeen(library, keyOf(title)))
      : titles
  const { shown, button } = useShowAll(listed, CREDITS_SHOWN)
  return (
    <section aria-label={department} className="grid gap-4 gutter">
      <h2 className={sectionHeading}>{department}</h2>
      {progress && (
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <SeenProgress {...progress} />
          <button
            type="button"
            aria-pressed={unseen}
            onClick={() => setUnseen(!unseen)}
            className="flex min-h-11 items-center gap-2 rounded-button px-4 font-bold inset-ring-2 inset-ring-current/45 hover:inset-ring-current aria-pressed:bg-film aria-pressed:text-film-ink aria-pressed:inset-ring-0"
          >
            <EyeOff />
            {m.seen_filter()}
          </button>
        </div>
      )}
      <ul>
        {shown.map((title) => (
          <li key={`${title.kind}${title.id}`}>
            <TitleLink
              title={title}
              className="-mx-3 grid min-h-14 grid-cols-[4rem_minmax(0,1fr)] items-baseline gap-x-4 rounded-2xl px-3 py-3 hover:bg-white/10 md:grid-cols-[6rem_minmax(0,3fr)_minmax(0,2fr)]"
            >
              <span className="font-bold text-white/80 tabular-nums">
                {title.year ?? m.to_come()}
              </span>
              <span className="text-xl leading-tight font-bold tracking-tight">
                {title.title}
                <SeenMark title={title} />
              </span>
              <span className="col-start-2 text-white/80 md:col-start-3">
                {[title.kind === 'tv' && m.tv_show(), title.role]
                  .filter(Boolean)
                  .join(', ')}
              </span>
            </TitleLink>
          </li>
        ))}
      </ul>
      {button}
    </section>
  )
}
