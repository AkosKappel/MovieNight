import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

import { FilmColours } from '@/components/film-colours'
import { Portrait } from '@/components/portrait'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import {
  cardGrid,
  cardSizes,
  TitleCard,
  TitleLink,
} from '@/components/title-link'
import { Fact } from '@/components/title-page'
import { sectionHeading } from '@/components/title-sections'
import { formatDate } from '@/lib/format'
import { pageHead } from '@/lib/head'
import { idParams, requireId } from '@/lib/params'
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
    loaderData ? pageHead(loaderData.name, { text: loaderData.biography }) : {},
  component: PersonPage,
})

function PersonPage() {
  const person = Route.useLoaderData()
  return (
    // People have no colours of their own; their best-known work lends them.
    <FilmColours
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
              className="aspect-4/5 w-full rounded-panel md:h-[min(62vh,36rem)] md:w-auto"
            />
          )}
          <div className={person.photo ? '' : 'pt-[12vh] md:col-span-2'}>
            <h1 className="text-[clamp(3rem,8vw,8.5rem)] leading-[0.88] tracking-[-0.055em] [overflow-wrap:anywhere]">
              {person.name}
            </h1>
            <dl className="mt-7 flex flex-wrap gap-x-9 gap-y-4">
              {person.department && (
                <Fact label="Known for">{person.department}</Fact>
              )}
              {person.born && (
                <Fact label="Born">{formatDate(person.born)}</Fact>
              )}
              {person.died && (
                <Fact label="Died">{formatDate(person.died)}</Fact>
              )}
              {person.birthplace && (
                <Fact label="Birthplace">{person.birthplace}</Fact>
              )}
            </dl>
          </div>
        </div>
        <Biography text={person.biography} />
        <div className="grid gap-[clamp(3rem,6vw,5rem)] rounded-t-panel bg-film-deep pt-[clamp(2rem,5vw,4rem)] pb-12 text-white">
          {person.knownFor.length > 0 && (
            <section aria-labelledby="known-for" className="grid gap-6 gutter">
              <h2 id="known-for" className={sectionHeading}>
                Best known for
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
        </div>
      </main>
      <div className="bg-film-deep text-white">
        <SiteFooter />
      </div>
    </FilmColours>
  )
}

function Biography({ text }: { text: string | null }) {
  const isLong = (text?.length ?? 0) > LONG_BIOGRAPHY
  const [open, setOpen] = useState(!isLong)
  if (!text) return <div className="h-9" />
  return (
    <section aria-label="Biography" className="gutter py-9">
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
          {open ? 'Show less' : 'Read on'}
        </button>
      )}
    </section>
  )
}

function CreditList({ group }: { group: Person['credits'][number] }) {
  const [all, setAll] = useState(false)
  const { department, titles } = group
  const shown = all ? titles : titles.slice(0, CREDITS_SHOWN)
  return (
    <section aria-label={department} className="grid gap-4 gutter">
      <h2 className={sectionHeading}>{department}</h2>
      <ul>
        {shown.map((title) => (
          <li key={`${title.kind}${title.id}`}>
            <TitleLink
              title={title}
              className="-mx-3 grid min-h-14 grid-cols-[4rem_minmax(0,1fr)] items-baseline gap-x-4 rounded-2xl px-3 py-3 hover:bg-white/10 md:grid-cols-[6rem_minmax(0,3fr)_minmax(0,2fr)]"
            >
              <span className="font-bold text-white/80 tabular-nums">
                {title.year ?? 'To come'}
              </span>
              <span className="text-xl leading-tight font-bold tracking-tight">
                {title.title}
              </span>
              <span className="col-start-2 text-white/80 md:col-start-3">
                {[title.kind === 'tv' && 'TV show', title.role]
                  .filter(Boolean)
                  .join(', ')}
              </span>
            </TitleLink>
          </li>
        ))}
      </ul>
      {!all && titles.length > CREDITS_SHOWN && (
        <button
          type="button"
          onClick={() => setAll(true)}
          className="min-h-14 justify-self-start rounded-button bg-film px-7 font-bold text-film-ink"
        >
          Show all {titles.length}
        </button>
      )}
    </section>
  )
}
