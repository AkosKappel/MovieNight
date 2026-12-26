import { Link, useNavigate, useRouter } from '@tanstack/react-router'
import { House, Library, Plus, RotateCw, Search } from 'lucide-react'
import type { ReactNode } from 'react'

import { useOnline } from '@/lib/offline'
import type { Palette } from '@/lib/palette'
import { m } from '@/paraglide/messages.js'
import { FilmColours } from './film-colours'
import {
  Burn,
  Countdown,
  Curtain,
  messageColours,
  TestCard,
} from './message-art'
import { SiteFooter } from './site-footer'
import { SiteHeader } from './site-header'

const button =
  'inline-flex min-h-14 items-center gap-2.5 rounded-button px-6 font-bold duration-150 hover:scale-103 active:scale-97 motion-safe:transition-transform'
const main = `${button} bg-film-ink text-film`
const other = `${button} inset-ring-2 inset-ring-current/45 hover:inset-ring-current`

/** A page about something that is not there, laid out like the page of a film. */
function MessagePage({
  art,
  colours,
  title,
  text,
  children,
}: {
  art: ReactNode
  colours: Palette
  title: string
  text: string
  children: ReactNode
}) {
  return (
    <FilmColours
      page
      poster={null}
      colours={colours}
      className="flex min-h-dvh flex-col"
    >
      <SiteHeader />
      <main
        id="main"
        tabIndex={-1}
        className="grid flex-1 content-start items-end gap-x-[clamp(1.5rem,5vw,5rem)] gap-y-8 gutter pt-2 pb-12 outline-none md:grid-cols-[auto_minmax(0,1fr)] md:content-center"
      >
        {art}
        <div className="grid justify-items-start gap-6">
          <h1 className="text-[clamp(3rem,8vw,8rem)] leading-[0.88] tracking-[-0.055em] [overflow-wrap:anywhere]">
            {title}
          </h1>
          <p className="max-w-[46ch] text-[clamp(1.125rem,1.6vw,1.375rem)] leading-[1.42] text-pretty">
            {text}
          </p>
          <div className="flex flex-wrap gap-2.5">{children}</div>
        </div>
      </main>
      <div className="rounded-t-panel bg-film-deep pt-2 text-white">
        <SiteFooter edge={false} />
      </div>
    </FilmColours>
  )
}

export function NotFoundPage() {
  const navigate = useNavigate()
  return (
    <MessagePage
      art={<Countdown number="404" />}
      colours={messageColours.countdown}
      title={m.not_found_title()}
      text={m.not_found_text()}
    >
      <form
        action="/search"
        className="flex w-full max-w-xl items-center rounded-button bg-film-ink p-1.5 text-film has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-film-ink"
        onSubmit={(event) => {
          event.preventDefault()
          const q = String(new FormData(event.currentTarget).get('q')).trim()
          navigate({ to: '/search', search: { q: q || undefined } })
        }}
      >
        <input
          type="search"
          name="q"
          autoComplete="off"
          aria-label={m.search_label()}
          placeholder={m.search_label()}
          className="min-h-12 min-w-0 flex-1 bg-transparent px-4 text-lg font-bold outline-none placeholder:text-current placeholder:opacity-85"
        />
        <button
          type="submit"
          aria-label={m.nav_search()}
          className="grid size-12 place-items-center rounded-2xl bg-film text-film-ink"
        >
          <Search />
        </button>
      </form>
      <Link to="/" className={other}>
        <House />
        {m.not_found_action()}
      </Link>
    </MessagePage>
  )
}

/** Plain links, because the page can also be shown without scripts. */
export function OfflinePage() {
  return (
    <MessagePage
      art={<TestCard />}
      colours={messageColours.testCard}
      title={m.offline_title()}
      text={m.offline_text()}
    >
      <a href="/library" className={main}>
        <Library />
        {m.offline_action()}
      </a>
    </MessagePage>
  )
}

export function ErrorPage() {
  const router = useRouter()
  if (!useOnline()) return <OfflinePage />
  return (
    <MessagePage
      art={<Burn />}
      colours={messageColours.burn}
      title={m.error_title()}
      text={m.error_text()}
    >
      <button
        type="button"
        className={main}
        onClick={() => router.invalidate()}
      >
        <RotateCw />
        {m.try_again()}
      </button>
      <Link to="/" className={other}>
        <House />
        {m.not_found_action()}
      </Link>
    </MessagePage>
  )
}

const endings = {
  gone: { title: m.room_gone_title, text: m.room_gone },
  full: { title: m.room_full_title, text: m.room_full },
  flood: { title: m.room_flood_title, text: m.room_flood },
}

/** A room nobody can enter, or stay in. */
export function RoomClosedPage({ why }: { why: keyof typeof endings }) {
  return (
    <MessagePage
      art={<Curtain />}
      colours={messageColours.curtain}
      title={endings[why].title()}
      text={endings[why].text()}
    >
      <Link to="/room" className={main}>
        <Plus />
        {m.room_other()}
      </Link>
      <Link to="/" className={other}>
        <House />
        {m.not_found_action()}
      </Link>
    </MessagePage>
  )
}
