import { useState } from 'react'
import { renderSVG } from 'uqr'

import { genreList } from '@/lib/browse'
import { minutesBetween } from '@/lib/evening'
import { formatTime } from '@/lib/format'
import { imageUrl } from '@/lib/image'
import type { ClientMessage, Preferences, Snapshot } from '@/lib/room'
import { m } from '@/paraglide/messages.js'
import type { getRoom } from '@/server/room/room.functions'
import { mainButton, plainButton } from './library-page'
import { useShowAll } from './show-all'
import { Toggle } from './toggle'

const SERVICES_SHOWN = 12
const MINUTE = 60_000
const heading = 'text-[clamp(1.5rem,2.4vw,2.125rem)] leading-tight'

export interface RoomProps {
  room: Snapshot
  send: (message: ClientMessage) => void
  connected: boolean
}

/** Where people gather, say what they need and wait for the start. */
export function RoomLobby({
  room,
  send,
  connected,
  code,
  available,
  onLeave,
}: RoomProps & {
  code: string
  available: NonNullable<Awaited<ReturnType<typeof getRoom>>>['available']
  onLeave: () => void
}) {
  const { you, people, together } = room
  const isHost = room.host === you.seat
  const host = people.find(({ seat }) => seat === room.host)?.name ?? ''
  const change = (changes: Partial<Preferences>) => {
    const { services, end, vetoes } = you
    send({ type: 'preferences', services, end, vetoes, ...changes })
  }
  const toggled = (list: number[], id: number) =>
    list.includes(id) ? list.filter((one) => one !== id) : [...list, id]
  const { shown, button } = useShowAll(available, SERVICES_SHOWN)
  const services = available.filter(
    (service) => shown.includes(service) || you.services.includes(service.id),
  )

  return (
    <div className="mx-auto grid w-full max-w-[110rem] grid-cols-1 gap-x-16 gap-y-12 gutter pt-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <div className="grid content-start gap-9">
        <Invitation code={code} />
        <section className="grid gap-4">
          <h2 className={heading}>{m.room_who()}</h2>
          <ul className="flex flex-wrap gap-2">
            {people.map(({ seat, name, away }) => (
              <li
                key={seat}
                className={`rounded-button px-5 py-3 text-xl font-bold tracking-tight [overflow-wrap:anywhere] ${seat === you.seat ? 'bg-ground-ink text-ground' : 'bg-chip'}`}
              >
                {name}
                {away && (
                  <span className="font-medium"> ({m.room_away()})</span>
                )}
              </li>
            ))}
          </ul>
          {people.length < 2 && (
            <p className="max-w-[44ch] text-lg text-pretty">
              {m.room_waiting_people()}
            </p>
          )}
        </section>
        <div className="grid justify-items-start gap-4">
          {room.problem && (
            <p role="alert" className="max-w-[44ch] text-lg font-bold">
              {room.problem === 'failed' ? m.room_failed() : m.room_no_films()}
            </p>
          )}
          {room.picking ? (
            <p role="status" className="text-xl font-bold">
              {m.room_picking()}
            </p>
          ) : isHost ? (
            <button
              type="button"
              disabled={!connected || people.length < 2}
              onClick={() => send({ type: 'start' })}
              className={`${mainButton} min-h-16! px-8! text-xl`}
            >
              {m.room_start()}
            </button>
          ) : (
            <p className="text-xl font-bold">{m.room_host_starts({ host })}</p>
          )}
          {together.end && (
            <p className="text-lg">
              {m.room_ends_by({ time: formatTime(new Date(together.end)) })}
            </p>
          )}
          <button
            type="button"
            onClick={onLeave}
            className="min-h-11 underline underline-offset-4"
          >
            {m.room_leave()}
          </button>
        </div>
      </div>
      <fieldset
        disabled={!connected}
        className="grid min-w-0 content-start gap-9"
      >
        <legend className="mb-6 text-[clamp(2rem,4vw,3.5rem)] leading-none font-bold tracking-[-0.045em]">
          {m.room_wishes()}
        </legend>
        <section className="grid gap-3">
          <h2 className={heading}>{m.room_until()}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <Toggle on={you.end === null} onClick={() => change({ end: null })}>
              {m.room_no_limit()}
            </Toggle>
            <input
              type="time"
              step={300}
              aria-label={m.room_until()}
              value={you.end ? toClockValue(you.end) : ''}
              onChange={({ target }) =>
                change({ end: target.value ? nextTime(target.value) : null })
              }
              className="min-h-12 rounded-button bg-chip px-4 text-lg font-bold"
            />
          </div>
        </section>
        <section className="grid gap-3">
          <h2 className={heading}>{m.room_not_tonight()}</h2>
          <div className="flex flex-wrap gap-2">
            {genreList('film').map(({ id, name }) => (
              <Toggle
                key={id}
                on={you.vetoes.includes(id)}
                onClick={() => change({ vetoes: toggled(you.vetoes, id) })}
              >
                {name}
              </Toggle>
            ))}
          </div>
        </section>
        <section className="grid justify-items-start gap-3">
          <h2 className={heading}>{m.settings_services()}</h2>
          <p className="max-w-[52ch] text-pretty">{m.room_services_hint()}</p>
          <div className="flex flex-wrap gap-2">
            {services.map(({ id, name, logo }) => (
              <Toggle
                key={id}
                on={you.services.includes(id)}
                onClick={() => change({ services: toggled(you.services, id) })}
              >
                {logo && (
                  <img
                    src={imageUrl(logo, 'w92')}
                    alt=""
                    loading="lazy"
                    className="mr-3 -ml-2 size-8 rounded-lg"
                  />
                )}
                {name}
              </Toggle>
            ))}
          </div>
          {button}
          <p className="text-sm">{m.justwatch()}</p>
        </section>
      </fieldset>
    </div>
  )
}

const canShare = () => typeof navigator !== 'undefined' && 'share' in navigator

/** The code, readable from across the room, with a QR code and a link. */
function Invitation({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  const url = `${window.location.origin}/room/${code}`
  const image = renderSVG(url, { border: 2, ecc: 'M' })

  async function invite() {
    try {
      if (canShare()) await navigator.share({ title: m.room_title(), url })
      else {
        await navigator.clipboard.writeText(url)
        setCopied(true)
      }
    } catch {
      // Closing the share sheet is not an error; the code is on the screen.
    }
  }
  return (
    <section className="flex flex-wrap items-center gap-x-8 gap-y-6">
      <img
        src={`data:image/svg+xml,${encodeURIComponent(image)}`}
        alt={m.room_qr()}
        className="size-40 rounded-art lg:size-48"
      />
      <div className="grid justify-items-start gap-4">
        <h1 className="grid gap-2">
          <span className="text-xl leading-tight tracking-tight">
            {m.room_code()}
          </span>
          <span className="text-[clamp(3rem,6.4vw,6.5rem)] leading-[0.85] tracking-[0.01em] tabular-nums">
            {code}
          </span>
        </h1>
        <button type="button" onClick={invite} className={plainButton}>
          {canShare() ? m.room_share() : m.room_copy()}
        </button>
        <p role="status" className="sr-only">
          {copied && m.room_copied()}
        </p>
        {copied && <p aria-hidden="true">{m.room_copied()}</p>}
      </div>
    </section>
  )
}

const toClockValue = (time: number) => {
  const date = new Date(time)
  return [date.getHours(), date.getMinutes()]
    .map((part) => String(part).padStart(2, '0'))
    .join(':')
}
/** The next moment the clock shows this time. */
const nextTime = (clock: string) => {
  const now = Math.floor(Date.now() / MINUTE) * MINUTE
  return now + (minutesBetween(toClockValue(now), clock) || 24 * 60) * MINUTE
}
