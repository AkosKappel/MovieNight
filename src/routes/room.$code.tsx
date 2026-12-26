import {
  createFileRoute,
  Link,
  notFound,
  useNavigate,
} from '@tanstack/react-router'
import {
  type FormEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react'

import { mainButton } from '@/components/library-page'
import { RoomLobby } from '@/components/room-lobby'
import { RoomResult } from '@/components/room-result'
import { RoomVote } from '@/components/room-vote'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { pageHead } from '@/lib/head'
import { MAX_NAME, personName, roomCode } from '@/lib/room'
import {
  giveUpSeat,
  lastName,
  type RoomStatus,
  readSeat,
  takeSeat,
  useRoom,
} from '@/lib/use-room'
import { m } from '@/paraglide/messages.js'
import { getRoom } from '@/server/room/room.functions'

export const Route = createFileRoute('/room/$code')({
  params: {
    parse: ({ code }) => {
      const parsed = roomCode.safeParse(code)
      if (!parsed.success) throw notFound()
      return { code: parsed.data }
    },
  },
  loader: ({ params }) => getRoom({ data: params.code }),
  head: () => pageHead(m.room_title()),
  component: RoomPage,
})

const endings: Partial<Record<RoomStatus, () => string>> = {
  gone: m.room_gone,
  full: m.room_full,
  flood: m.room_flood,
}

function RoomPage() {
  const { code } = Route.useParams()
  const found = Route.useLoaderData()
  const navigate = useNavigate()
  const [seat, setSeat] = useState<ReturnType<typeof readSeat>>()
  /** Storage is read after hydration, because the server does not have it. */
  const [asked, setAsked] = useState(false)
  useEffect(() => {
    setSeat(readSeat(code))
    setAsked(true)
  }, [code])
  const { room, status, send } = useRoom(code, found ? seat : undefined)

  // Only a vote that ends in front of the user turns the lights down.
  const before = useRef(room?.phase)
  const [live, setLive] = useState(false)
  useEffect(() => {
    if (before.current === 'voting' && room?.phase === 'result') setLive(true)
    if (room?.phase === 'voting') setLive(false)
    if (before.current && before.current !== room?.phase) {
      // A new page in all but its address.
      document.getElementById('main')?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    }
    before.current = room?.phase
  }, [room?.phase])

  // A new seat starts with the services from the settings.
  const [fresh, setFresh] = useState(false)
  const services = found?.services
  useEffect(() => {
    if (!fresh || status !== 'open' || !services) return
    send({ type: 'preferences', services, end: null, vetoes: [] })
    setFresh(false)
  }, [fresh, status, services, send])

  const ending = found ? endings[status] : m.room_gone
  if (!found || ending) {
    return (
      <Frame>
        <div className="grid justify-items-start gap-7 gutter py-8">
          <h1 className="max-w-[18ch] text-[clamp(2.25rem,5vw,4.5rem)] leading-[0.95] tracking-[-0.045em] text-balance">
            {ending?.()}
          </h1>
          <Link to="/room" className={mainButton}>
            {m.room_other()}
          </Link>
        </div>
      </Frame>
    )
  }
  if (asked && !seat) {
    return (
      <Frame>
        <NameForm
          onName={(name) => {
            setFresh(true)
            setSeat(takeSeat(code, name))
          }}
        />
      </Frame>
    )
  }
  if (!room) {
    return (
      <Frame>
        <p role="status" className="gutter py-8 text-2xl font-bold">
          {m.room_connecting()}
        </p>
      </Frame>
    )
  }

  const shared = { room, send, connected: status === 'open' }
  return (
    <Frame>
      <p role="status" className="sr-only">
        {newsOf(room)}
      </p>
      {status !== 'open' && (
        <p
          role="alert"
          className="fixed inset-x-0 top-0 z-30 bg-ground-ink px-4 py-3 text-center font-bold text-ground"
        >
          {m.room_connecting()}
        </p>
      )}
      {room.phase === 'lobby' && (
        <RoomLobby
          {...shared}
          code={code}
          available={found.available}
          onLeave={() => {
            send({ type: 'leave' })
            giveUpSeat(code)
            navigate({ to: '/room' })
          }}
        />
      )}
      {room.phase === 'voting' && (
        <RoomVote key={room.films.join()} {...shared} />
      )}
      {room.phase === 'result' && room.result && (
        <RoomResult {...shared} result={room.result} live={live} />
      )}
    </Frame>
  )
}

/** What changed, for those who listen instead of look. */
function newsOf({
  phase,
  people,
  result,
}: NonNullable<ReturnType<typeof useRoom>['room']>) {
  if (phase === 'lobby') {
    return m.room_people_here({
      names: people.map(({ name }) => name).join(', '),
    })
  }
  if (phase === 'voting') {
    const done = people.filter(({ finished }) => finished).length
    return done > 0 ? m.room_finished_count({ done, total: people.length }) : ''
  }
  return result?.matches.length ? m.room_match() : m.room_no_match()
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main
        id="main"
        tabIndex={-1}
        className="flex flex-1 flex-col pb-10 outline-none"
      >
        {children}
      </main>
      <SiteFooter />
    </div>
  )
}

function NameForm({ onName }: { onName: (name: string) => void }) {
  const [name, setName] = useState(lastName)
  function submit(event: FormEvent) {
    event.preventDefault()
    const valid = personName.safeParse(name).data
    if (valid) onName(valid)
  }
  return (
    <form
      onSubmit={submit}
      className="grid grid-cols-1 justify-items-start gap-6 gutter py-8"
    >
      <label
        htmlFor="name"
        className="text-[clamp(2.5rem,7vw,6rem)] leading-[0.92] font-bold tracking-[-0.055em]"
      >
        {m.room_your_name()}
      </label>
      <p className="max-w-[44ch] text-xl text-pretty">{m.room_name_hint()}</p>
      <div className="flex w-full max-w-xl flex-wrap gap-2">
        <input
          id="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={MAX_NAME}
          required
          autoComplete="given-name"
          className="min-h-16 min-w-0 flex-[1_1_14rem] rounded-button bg-chip px-5 text-2xl font-bold tracking-tight"
        />
        <button
          type="submit"
          className={`${mainButton} min-h-16! px-8! text-xl`}
        >
          {m.room_enter()}
        </button>
      </div>
    </form>
  )
}
