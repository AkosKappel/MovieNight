import { createFileRoute, Link } from '@tanstack/react-router'
import {
  ArrowDown,
  ArrowUp,
  Check,
  Equal,
  Lightbulb,
  Share2,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { SearchField } from '@/components/field'
import { FilmColours } from '@/components/film-colours'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { TitleCard } from '@/components/title-link'
import { Fact } from '@/components/title-page'
import { textLink } from '@/components/title-sections'
import { genres } from '@/lib/browse'
import { readPlayed, savePlayed } from '@/lib/daily'
import { formatDate, regionName } from '@/lib/format'
import { filmOf, type Guess, gameOf, marksOf, TRIES } from '@/lib/guess'
import { pageHead } from '@/lib/head'
import { imageUrl } from '@/lib/image'
import { canShare, share } from '@/lib/share'
import { useNow } from '@/lib/use-now'
import { today } from '@/library/library'
import { m } from '@/paraglide/messages.js'
import { getRiddle, searchAll } from '@/server/titles.functions'
import type { ListedTitle } from '@/server/tmdb/shared'

const SAVED = 'movienight-guess'
const TYPING_PAUSE_MS = 250
const FOUND_SHOWN = 6

type Riddle = Awaited<ReturnType<typeof getRiddle>>

export const Route = createFileRoute('/guess')({
  head: () =>
    pageHead(m.guess_title(), { path: '/guess', text: m.guess_tile() }),
  component: GuessPage,
})

function GuessPage() {
  // The visitor's day, which the server does not know.
  const day = useNow() && today()
  const [film, setFilm] = useState<Riddle>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!day || failed) return
    let current = true
    setFilm(undefined)
    getRiddle({ data: filmOf(day) }).then(
      (answer) => current && setFilm(answer),
      () => current && setFailed(true),
    )
    return () => {
      current = false
    }
  }, [day, failed])
  return (
    // The colours are the first clue.
    <FilmColours
      page
      poster={film?.poster ?? null}
      className="flex min-h-dvh flex-col"
    >
      <SiteHeader />
      <main
        id="main"
        tabIndex={-1}
        className="grid min-h-dvh grid-cols-1 content-start gap-7 gutter pt-4 pb-16 outline-none"
      >
        <div className="grid gap-4">
          <h1 className="text-[clamp(2.75rem,8vw,7.5rem)] leading-[0.9] tracking-[-0.055em]">
            {m.guess_title()}
          </h1>
          <p className="max-w-[48ch] text-[clamp(1.125rem,1.6vw,1.375rem)] leading-snug text-pretty">
            {m.guess_intro()}
          </p>
        </div>
        {failed ? (
          <div role="alert" className="grid justify-items-start gap-5">
            <p className="text-2xl font-bold">{m.guess_failed()}</p>
            <button
              type="button"
              className={button}
              onClick={() => setFailed(false)}
            >
              {m.try_again()}
            </button>
          </div>
        ) : day && film ? (
          <Game key={day} day={day} film={film} />
        ) : (
          <div role="status" className="grid gap-x-8 lg:grid-cols-[3fr_2fr]">
            <span className="sr-only">{m.loading()}</span>
            <div className="skeleton aspect-video rounded-panel" />
          </div>
        )}
      </main>
      <SiteFooter />
    </FilmColours>
  )
}

const button =
  'inline-flex min-h-14 items-center justify-center gap-2.5 rounded-button bg-film-ink px-6 font-bold text-film'

function Game({ day, film }: { day: string; film: Riddle }) {
  const [guesses, setGuesses] = useState(() =>
    readPlayed<Guess[]>(SAVED, day, []),
  )
  const { found, over, width, clues } = gameOf(film.id, guesses)
  const picture = film.backdrop ?? film.poster

  function add(guess: Guess) {
    const next = [...guesses, guess]
    setGuesses(next)
    savePlayed(SAVED, day, next)
  }

  const shown = cluesOf(film).slice(0, over ? undefined : clues)
  return (
    <div className="grid items-start gap-x-8 gap-y-7 lg:grid-cols-[3fr_2fr]">
      <div className="grid gap-7">
        <div className="relative aspect-video overflow-hidden rounded-panel bg-film-deep">
          {picture && width && (
            <Pixels image={imageUrl(picture, 'w300')} width={width} />
          )}
          {picture && !width && (
            <img
              src={imageUrl(picture, 'w1280')}
              alt=""
              className="unveil size-full object-cover"
            />
          )}
        </div>
        {shown.length > 0 && (
          <dl
            aria-label={m.guess_clues()}
            className="flex flex-wrap gap-x-9 gap-y-4"
          >
            {shown.map(({ label, value }) => (
              <Fact key={label} label={label}>
                {value}
              </Fact>
            ))}
          </dl>
        )}
      </div>
      <div className="grid gap-6">
        <p role="status" className="text-2xl font-bold tracking-tight">
          {found
            ? m.guess_found({ number: guesses.length })
            : over
              ? m.guess_lost()
              : m.guess_try({ number: guesses.length + 1, total: TRIES })}
        </p>
        {over ? (
          <Answer day={day} film={film} guesses={guesses} />
        ) : (
          <Search
            // Empty again after every try.
            key={guesses.length}
            focus={guesses.length > 0}
            tried={guesses}
            onChoose={({ id, title, year }) => add({ id, title, year })}
            onSkip={() => add({})}
          />
        )}
        {guesses.length > 0 && (
          <ol aria-label={m.guess_tries()} className="grid gap-2">
            {guesses.map((guess, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: tries are only added
              <Try key={i} guess={guess} film={film} />
            ))}
          </ol>
        )}
      </div>
    </div>
  )
}

/** From what helps least to what gives it away. */
function cluesOf(film: Riddle) {
  const decade = film.year && Math.floor(film.year / 10) * 10
  return [
    { label: m.fact_year(), value: decade && m.statistics_decade({ decade }) },
    {
      label: film.genres.length > 1 ? m.fact_genres() : m.fact_genre(),
      value: film.genres
        .slice(0, 3)
        .flatMap((id) => genres.film[id]?.() ?? [])
        .join(', '),
    },
    {
      label: m.detail_countries({ count: film.countries.length }),
      value: film.countries.map(regionName).join(', '),
    },
    { label: m.job_director(), value: film.maker },
    { label: m.guess_lead(), value: film.lead },
  ].map((clue) => ({ ...clue, value: clue.value || '?' }))
}

/** The picture in so few pixels that only its colours are left. */
function Pixels({ image, width }: { image: string; width: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let current = true
    const picture = new Image()
    picture.crossOrigin = 'anonymous'
    picture.src = image
    picture.decode().then(
      () => {
        const context = canvas.current?.getContext('2d')
        if (!current || !context) return
        const height = Math.max(2, Math.round((width * 9) / 16))
        context.canvas.width = width
        context.canvas.height = height
        context.imageSmoothingQuality = 'high'
        context.drawImage(picture, 0, 0, width, height)
      },
      // The clues in words are enough to go on.
      () => {},
    )
    return () => {
      current = false
    }
  }, [image, width])
  return (
    <canvas
      ref={canvas}
      role="img"
      aria-label={m.guess_picture()}
      className="size-full [image-rendering:pixelated]"
    />
  )
}

function Search({
  focus,
  tried,
  onChoose,
  onSkip,
}: {
  focus: boolean
  tried: Guess[]
  onChoose: (film: ListedTitle) => void
  onSkip: () => void
}) {
  const [text, setText] = useState('')
  const [answer, setAnswer] = useState<{ q: string; films?: ListedTitle[] }>()
  const q = text.trim()
  useEffect(() => {
    if (!q) return
    let current = true
    const timer = setTimeout(() => {
      searchAll({ data: { q, type: 'film' } }).then(
        ({ titles }) => current && setAnswer({ q, films: titles }),
        () => current && setAnswer({ q }),
      )
    }, TYPING_PAUSE_MS)
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [q])
  const films = q
    ? answer?.films
        ?.filter(({ id }) => !tried.some((guess) => guess.id === id))
        .slice(0, FOUND_SHOWN)
    : []
  return (
    <div className="grid gap-3 rounded-panel bg-ground p-4 text-ground-ink">
      <SearchField
        value={text}
        onChange={setText}
        label={m.guess_search()}
        busy={Boolean(q) && answer?.q !== q}
        maxLength={100}
        // The field that had the focus is gone after a try.
        autoFocus={focus}
        className="min-h-14 text-lg"
      />
      {/* Without posters, which could simply be compared with the picture. */}
      <ul className="grid gap-1">
        {films?.map((film) => (
          <li key={film.id}>
            <button
              type="button"
              onClick={() => onChoose(film)}
              className="flex min-h-12 w-full items-baseline justify-between gap-4 rounded-2xl px-4 py-3 text-left hover:bg-chip"
            >
              <span className="min-w-0 leading-tight font-bold [overflow-wrap:anywhere]">
                {film.title}
              </span>
              {film.year}
            </button>
          </li>
        ))}
      </ul>
      {q && answer?.q === q && !films?.length && (
        <p role="status" className="px-4">
          {answer.films ? m.guess_nothing() : m.palette_failed()}
        </p>
      )}
      <button
        type="button"
        onClick={onSkip}
        className="flex min-h-12 items-center justify-center gap-2.5 rounded-button bg-chip px-5 font-bold"
      >
        <Lightbulb />
        {m.guess_skip()}
      </button>
    </div>
  )
}

function Try({ guess, film }: { guess: Guess; film: Riddle }) {
  const isRight = guess.id === film.id
  const Icon = isRight ? Check : guess.id ? X : Lightbulb
  const difference = (film.year ?? 0) - (guess.year ?? 0)
  return (
    <li className="flex items-center gap-4 rounded-art px-4 py-3 inset-ring-2 inset-ring-current/30">
      <Icon />
      <span className="min-w-0 flex-1">
        <span className="block leading-tight font-bold [overflow-wrap:anywhere]">
          {guess.id
            ? [guess.title, guess.year].filter(Boolean).join(', ')
            : m.guess_skipped()}
        </span>
        {guess.year && film.year && !isRight && (
          <span className="flex items-center gap-1.5">
            {difference > 0
              ? m.guess_newer()
              : difference < 0
                ? m.guess_older()
                : m.guess_same_year()}
            {difference > 0 ? (
              <ArrowUp className="size-4" />
            ) : difference < 0 ? (
              <ArrowDown className="size-4" />
            ) : (
              <Equal className="size-4" />
            )}
          </span>
        )}
      </span>
    </li>
  )
}

function Answer({
  day,
  film,
  guesses,
}: {
  day: string
  film: Riddle
  guesses: Guess[]
}) {
  const { found } = gameOf(film.id, guesses)
  return (
    <div className="grid gap-6 sm:grid-cols-[minmax(0,15rem)_1fr]">
      <article className="max-w-60 rounded-3xl inset-ring-2 inset-ring-current/30">
        <TitleCard title={film} sizes="15rem" />
      </article>
      <div className="grid content-start justify-items-start gap-3">
        <button
          type="button"
          className={button}
          onClick={() =>
            share({
              text: `${m.guess_title()}, ${formatDate(day)}: ${found ? guesses.length : '–'}/${TRIES}\n${marksOf(film.id, guesses)}`,
              url: `${window.location.origin}/guess`,
            })
          }
        >
          <Share2 />
          {canShare() ? m.degrees_share_button() : m.degrees_copy_button()}
        </button>
        <p className="mt-2">{m.guess_tomorrow()}</p>
        <Link to="/degrees" className={textLink}>
          {m.degrees_title()}
        </Link>
      </div>
    </div>
  )
}
