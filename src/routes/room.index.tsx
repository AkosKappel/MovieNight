import {
  createFileRoute,
  useHydrated,
  useNavigate,
} from '@tanstack/react-router'
import { type FormEvent, useState } from 'react'

import { mainButton, plainButton } from '@/components/library-page'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { pageHead } from '@/lib/head'
import { CODE_LENGTH, roomCode } from '@/lib/room'
import { m } from '@/paraglide/messages.js'
import { createRoom } from '@/server/room/room.functions'

export const Route = createFileRoute('/room/')({
  head: () => pageHead(m.room_title(), { path: '/room', text: m.room_intro() }),
  component: RoomsPage,
})

function RoomsPage() {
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
        className="grid flex-1 grid-cols-1 content-start gap-10 gutter pt-4 pb-16 outline-none"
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
        <form onSubmit={enter} className="grid justify-items-start gap-3">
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
              className="min-h-14 w-[9.5em] rounded-button bg-chip px-5 text-xl font-bold tracking-[0.12em] uppercase"
            />
            <button type="submit" disabled={!hydrated} className={plainButton}>
              {m.room_join()}
            </button>
          </div>
          <p id="code-problem" role="status" className="min-h-6">
            {wrong && m.room_code_wrong()}
          </p>
        </form>
      </main>
      <SiteFooter />
    </div>
  )
}
