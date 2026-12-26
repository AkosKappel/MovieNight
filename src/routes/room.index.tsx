import {
  createFileRoute,
  useHydrated,
  useNavigate,
} from '@tanstack/react-router'
import { Check } from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { field } from '@/components/field'
import { FilmColours } from '@/components/film-colours'
import { mainButton, plainButton } from '@/components/library-page'
import { Poster } from '@/components/poster'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { pageHead } from '@/lib/head'
import { CODE_LENGTH, roomCode } from '@/lib/room'
import { m } from '@/paraglide/messages.js'
import { createRoom } from '@/server/room/room.functions'
import { getTitles } from '@/server/titles.functions'
import type { ListedTitle } from '@/server/tmdb/shared'

/** Drawn as a hand of cards. */
const CARDS = 3

export const Route = createFileRoute('/room/')({
  loader: async () => {
    const { titles } = await getTitles({
      data: { kind: 'film', filters: {} },
    })
    return titles.filter(({ poster }) => poster).slice(0, CARDS)
  },
  head: () => pageHead(m.room_title(), { path: '/room', text: m.room_intro() }),
  component: RoomsPage,
})

const places = [
  '-translate-x-[62%] translate-y-[5%] -rotate-9',
  'translate-x-[62%] translate-y-[5%] rotate-9',
  'z-1',
]

/** The last card lies on top, with the vote that only its owner sees. */
function Hand({ films }: { films: ListedTitle[] }) {
  return (
    <div
      aria-hidden="true"
      className="grid place-items-center overflow-hidden py-10 *:col-start-1 *:row-start-1 lg:col-start-2 lg:row-span-2 lg:row-start-1"
    >
      {films.map(({ id, poster }, i) => (
        <FilmColours
          key={id}
          poster={poster}
          className={`relative w-[clamp(8.5rem,17vw,19rem)] rounded-panel p-[4%] ${places[i]}`}
        >
          <Poster
            poster={poster}
            sizes="(min-width: 1024px) 17vw, 9rem"
            className="aspect-2/3 w-full rounded-art"
          />
          {i === CARDS - 1 && (
            <span className="absolute inset-x-0 -bottom-6 mx-auto grid size-16 place-items-center rounded-full bg-film-ink text-film sm:size-20">
              <Check className="size-8 sm:size-10" />
            </span>
          )}
        </FilmColours>
      ))}
    </div>
  )
}

function RoomsPage() {
  const films = Route.useLoaderData()
  const navigate = useNavigate()
  const hydrated = useHydrated()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [text, setText] = useState('')
  const [wrong, setWrong] = useState(false)

  async function create() {
    setBusy(true)
    const code = await createRoom().catch(() => null)
    if (code) return navigate({ to: '/room/$code', params: { code } })
    setBusy(false)
    setFailed(true)
  }
  function enter(event: FormEvent) {
    event.preventDefault()
    const code = roomCode.safeParse(text).data
    if (code) navigate({ to: '/room/$code', params: { code } })
    else setWrong(true)
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main
        id="main"
        tabIndex={-1}
        className="grid flex-1 grid-cols-1 content-start gap-x-12 gap-y-10 gutter pt-4 pb-16 outline-none lg:grid-cols-[1.1fr_1fr] lg:grid-rows-[auto_1fr]"
      >
        <div className="grid gap-6">
          <h1 className="text-[clamp(2.75rem,8vw,7.5rem)] leading-[0.9] tracking-[-0.055em]">
            {m.room_title()}
          </h1>
          <p className="max-w-[44ch] text-[clamp(1.25rem,2vw,1.75rem)] leading-snug font-bold tracking-tight text-pretty">
            {m.room_intro()}
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              disabled={!hydrated || busy}
              onClick={create}
              className={`${mainButton} min-h-16! px-8! text-xl`}
            >
              {m.room_create()}
            </button>
            {failed && <p role="alert">{m.room_create_failed()}</p>}
          </div>
        </div>
        <form
          onSubmit={enter}
          className="grid content-start justify-items-start gap-3"
        >
          <label htmlFor="code" className="text-xl font-bold tracking-tight">
            {m.room_have_code()}
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id="code"
              value={text}
              onChange={(event) => {
                setText(event.target.value)
                setWrong(false)
              }}
              // Room for spaces and dashes people add.
              maxLength={CODE_LENGTH + 4}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-invalid={wrong}
              aria-describedby="code-problem"
              className={`w-[9.5em] text-xl tracking-[0.12em] uppercase aria-invalid:inset-ring-[2.5px] ${field} min-h-14!`}
            />
            <button type="submit" disabled={!hydrated} className={plainButton}>
              {m.room_join()}
            </button>
          </div>
          <p id="code-problem" role="status" className="min-h-6">
            {wrong && m.room_code_wrong()}
          </p>
        </form>
        <Hand films={films} />
      </main>
      <SiteFooter />
    </div>
  )
}
