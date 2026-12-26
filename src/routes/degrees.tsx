import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { FilmColours } from '@/components/film-colours'
import { mainButton, plainButton } from '@/components/library-page'
import { Portrait } from '@/components/portrait'
import { Poster } from '@/components/poster'
import { useShowAll } from '@/components/show-all'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { cardGrid, cardSizes } from '@/components/title-link'
import { filmsIn, puzzleOf, type Step } from '@/lib/degrees'
import { formatDate } from '@/lib/format'
import { pageHead } from '@/lib/head'
import { canShare, share } from '@/lib/share'
import { today } from '@/library/library'
import { m } from '@/paraglide/messages.js'
import { getStep } from '@/server/titles.functions'

const SAVED = 'movienight-degrees'
const LINKS_SHOWN = 20

export const Route = createFileRoute('/degrees')({
  head: () =>
    pageHead(m.degrees_title(), { path: '/degrees', text: m.degrees_tile() }),
  component: DegreesPage,
})

/** The way found so far today, without the first person. */
function readPath(day: string): Step[] {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVED) ?? '{}')
    return saved.day === day ? saved.path : []
  } catch {
    return []
  }
}
function savePath(day: string, path: Step[]) {
  try {
    localStorage.setItem(SAVED, JSON.stringify({ day, path }))
  } catch {
    // The puzzle works without storage, only a reload starts it again.
  }
}

function DegreesPage() {
  // The visitor's day, which the server does not know.
  const [day, setDay] = useState<string>()
  useEffect(() => setDay(today()), [])
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main
        id="main"
        tabIndex={-1}
        // The footer would jump when the films arrive.
        className="grid min-h-dvh grid-cols-1 content-start gap-8 gutter pt-4 pb-16 outline-none"
      >
        <h1 className="text-[clamp(2.75rem,8vw,7.5rem)] leading-[0.9] tracking-[-0.055em]">
          {m.degrees_title()}
        </h1>
        {day ? (
          <Puzzle key={day} day={day} />
        ) : (
          <p role="status">{m.loading()}</p>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}

function Puzzle({ day }: { day: string }) {
  const { from, to, best } = puzzleOf(day)
  const [ends, setEnds] = useState<[Step, Step]>()
  const [path, setPath] = useState(() => readPath(day))
  const [links, setLinks] = useState<Step[]>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const last = path.at(-1)
  const { type, id } = last ?? { type: 'person', id: from }
  const solved = type === 'person' && id === to

  // biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` asks again
  useEffect(() => {
    let current = true
    Promise.all(
      [from, to].map((id) => getStep({ data: { type: 'person', id } })),
    ).then(
      ([a, b]) => current && setEnds([a.step, b.step]),
      () => current && setFailed(true),
    )
    return () => {
      current = false
    }
  }, [from, to, attempt])

  // biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` asks again
  useEffect(() => {
    let current = true
    setLinks(undefined)
    getStep({ data: { type, id } }).then(
      (answer) => current && setLinks(answer.links),
      () => current && setFailed(true),
    )
    return () => {
      current = false
    }
  }, [type, id, attempt])

  function go(next: Step[]) {
    setPath(next)
    savePath(day, next)
  }

  if (failed) {
    return (
      <div role="alert" className="grid justify-items-start gap-5">
        <p className="text-2xl font-bold">{m.degrees_failed()}</p>
        <button
          type="button"
          className={mainButton}
          onClick={() => {
            setFailed(false)
            setAttempt(attempt + 1)
          }}
        >
          {m.try_again()}
        </button>
      </div>
    )
  }
  if (!ends) return <p role="status">{m.loading()}</p>

  const [start, target] = ends
  const films = filmsIn(path)
  return (
    <>
      <p className="max-w-[40ch] text-[clamp(1.35rem,2.4vw,2rem)] leading-snug font-bold tracking-tight text-pretty">
        {m.degrees_task({ from: start.name, to: target.name })}{' '}
        <span className="font-medium">{m.degrees_best({ count: best })}</span>
      </p>
      <ol
        aria-label={m.degrees_path()}
        className="flex flex-wrap items-stretch gap-2.5"
      >
        {[start, ...path].map((step, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the place is part of a step, a film can come twice
          <li key={i} className="flex">
            <PathStep step={step} />
          </li>
        ))}
        {!solved && (
          <li className="flex items-stretch gap-2.5">
            <span className="grid w-14 place-items-center rounded-art bg-chip text-3xl font-bold">
              <span aria-hidden="true">?</span>
              <span className="sr-only">{m.degrees_missing()}</span>
            </span>
            <PathStep step={target} />
          </li>
        )}
      </ol>
      <div className="flex flex-wrap items-center gap-2">
        {solved && (
          <button
            type="button"
            className={mainButton}
            onClick={() =>
              share({
                text: m.degrees_share({
                  day: formatDate(day),
                  from: start.name,
                  to: target.name,
                  count: films,
                }),
                url: `${window.location.origin}/degrees`,
              })
            }
          >
            {canShare() ? m.degrees_share_button() : m.degrees_copy_button()}
          </button>
        )}
        {path.length > 0 && !solved && (
          <button
            type="button"
            className={plainButton}
            onClick={() => go(path.slice(0, -1))}
          >
            {m.degrees_undo()}
          </button>
        )}
        {path.length > 0 && (
          <button type="button" className={plainButton} onClick={() => go([])}>
            {m.evening_again()}
          </button>
        )}
      </div>
      <p role="status" className={solved ? 'text-2xl font-bold' : 'sr-only'}>
        {solved
          ? films <= best
            ? m.degrees_solved_best({ count: films })
            : m.degrees_solved({ count: films, best })
          : links && `${links.length}`}
      </p>
      {!solved && (
        <Links
          key={`${type}${id}`}
          heading={
            type === 'person'
              ? m.degrees_films_of({ name: last?.name ?? start.name })
              : m.degrees_cast_of({ name: last?.name ?? '' })
          }
          links={links}
          target={to}
          onChoose={(step) => go([...path, step])}
        />
      )}
    </>
  )
}

function PathStep({ step }: { step: Step }) {
  const text =
    'max-w-44 self-center text-lg leading-tight font-bold tracking-tight [overflow-wrap:anywhere]'
  return step.type === 'film' ? (
    <FilmColours
      poster={step.image}
      className="flex gap-3 rounded-3xl p-2 pr-4"
    >
      <Poster
        poster={step.image}
        sizes="4rem"
        className="aspect-2/3 w-14 rounded-2xl"
      />
      <span className={text}>{step.name}</span>
    </FilmColours>
  ) : (
    <span className="flex gap-3 rounded-3xl bg-chip p-2 pr-4">
      <Portrait
        name={step.name}
        photo={step.image}
        sizes="4rem"
        className="aspect-2/3 w-14 rounded-2xl"
      />
      <span className={text}>{step.name}</span>
    </span>
  )
}

function Links({
  heading,
  links,
  target,
  onChoose,
}: {
  heading: string
  links: Step[] | undefined
  target: number
  onChoose: (step: Step) => void
}) {
  const [text, setText] = useState('')
  const wanted = plain(text)
  const isTarget = ({ type, id }: Step) => type === 'person' && id === target
  const found = (links ?? [])
    .filter(({ name }) => plain(name).includes(wanted))
    // The end of the way should not hide behind "show all".
    .sort((a, b) => Number(isTarget(b)) - Number(isTarget(a)))
  const { shown, button } = useShowAll(found, LINKS_SHOWN)
  return (
    <section className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="max-w-[24ch] text-[clamp(1.75rem,3.4vw,3rem)]">
          {heading}
        </h2>
        <input
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={m.degrees_filter()}
          aria-label={m.degrees_filter()}
          className="min-h-12 w-full rounded-button bg-chip px-5 font-bold placeholder:font-medium placeholder:text-current/70 sm:w-64"
        />
      </div>
      {!links && <p role="status">{m.loading()}</p>}
      {links && found.length === 0 && (
        <p className="text-lg">{m.degrees_nothing()}</p>
      )}
      <ul className={cardGrid}>
        {shown.map((step) => (
          <li key={step.id} className="flex">
            <button
              type="button"
              onClick={() => onChoose(step)}
              className={`flex w-full flex-col gap-3 rounded-3xl p-2 pb-4 text-left duration-200 ease-settle hover:-translate-y-1 motion-safe:transition-transform ${isTarget(step) ? 'bg-ground-ink text-ground' : 'bg-chip'}`}
            >
              {step.type === 'film' ? (
                <Poster
                  poster={step.image}
                  sizes={cardSizes}
                  className="aspect-2/3 w-full rounded-2xl"
                />
              ) : (
                <Portrait
                  name={step.name}
                  photo={step.image}
                  sizes={cardSizes}
                  className="aspect-2/3 w-full rounded-2xl"
                />
              )}
              <span className="px-1.5 leading-tight [overflow-wrap:anywhere]">
                <strong className="block text-lg leading-tight tracking-tight">
                  {step.name}
                </strong>
                {step.year}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {button}
    </section>
  )
}

const plain = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
