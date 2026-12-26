import { useCallback, useEffect, useRef, useState } from 'react'

import {
  type ClientMessage,
  closed,
  ROOM_HOURS,
  type Snapshot,
} from '@/lib/room'

const SEATS = 'movienight-rooms'
const NAME = 'movienight-name'
const HOUR = 60 * 60 * 1000
const BEAT = 15_000
/** Without an answer for this long the connection is dead, whatever the browser says. */
const SILENCE = 35_000
const LONGEST_WAIT = 8_000

interface Seat {
  token: string
  name: string
  until: number
}

/** The seats this browser has in rooms that still exist. */
function readSeats(): Record<string, Seat> {
  try {
    const seats: Record<string, Seat> = JSON.parse(
      localStorage.getItem(SEATS) ?? '{}',
    )
    return Object.fromEntries(
      Object.entries(seats).filter(([, { until }]) => until > Date.now()),
    )
  } catch {
    return {}
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Without storage a reload asks for the name again and takes a new seat.
  }
}

export const readSeat = (code: string): Seat | undefined => readSeats()[code]

export function takeSeat(code: string, name: string): Seat {
  const until = Date.now() + ROOM_HOURS * HOUR
  const token = readSeat(code)?.token ?? crypto.randomUUID()
  const seat = { token, name, until }
  write(SEATS, JSON.stringify({ ...readSeats(), [code]: seat }))
  write(NAME, name)
  return seat
}

export function giveUpSeat(code: string) {
  const { [code]: _, ...rest } = readSeats()
  write(SEATS, JSON.stringify(rest))
}

export function lastName() {
  try {
    return localStorage.getItem(NAME) ?? ''
  } catch {
    return ''
  }
}

export type RoomStatus = 'connecting' | 'open' | 'gone' | 'full' | 'flood'

/** The room as the server last sent it, over a connection that repairs itself. */
export function useRoom(code: string, seat: Seat | undefined) {
  const [room, setRoom] = useState<Snapshot>()
  const [status, setStatus] = useState<RoomStatus>('connecting')
  const socket = useRef<WebSocket>(undefined)
  const { token, name } = seat ?? {}

  const send = useCallback((message: ClientMessage) => {
    if (socket.current?.readyState === WebSocket.OPEN) {
      socket.current.send(JSON.stringify(message))
    }
  }, [])

  useEffect(() => {
    if (!token || !name) return
    let over = false
    let wait = 500
    let heard = 0
    let retry: ReturnType<typeof setTimeout> | undefined

    function connect() {
      clearTimeout(retry)
      const { protocol, host } = window.location
      const ws = new WebSocket(
        `${protocol === 'https:' ? 'wss' : 'ws'}://${host}/rooms/${code}/socket`,
      )
      drop(socket.current)
      socket.current = ws
      heard = Date.now()
      ws.onopen = () => {
        if (token && name) send({ type: 'join', name, token })
      }
      ws.onmessage = ({ data }) => {
        heard = Date.now()
        if (data === 'pong') return
        wait = 500
        setRoom(JSON.parse(data))
        setStatus('open')
      }
      ws.onclose = (event) => {
        const reason = (['gone', 'full', 'flood'] as const).find(
          (name) => closed[name] === event.code,
        )
        if (reason) {
          over = true
          setStatus(reason)
          return
        }
        setStatus('connecting')
        retry = setTimeout(connect, wait)
        wait = Math.min(wait * 2, LONGEST_WAIT)
      }
    }
    /** A phone that wakes up should not wait for the next attempt. */
    function wake() {
      if (over || document.visibilityState === 'hidden') return
      if (socket.current?.readyState !== WebSocket.OPEN) connect()
      else check()
    }
    function check() {
      const ws = socket.current
      if (over || ws?.readyState !== WebSocket.OPEN) return
      if (Date.now() - heard > SILENCE) {
        setStatus('connecting')
        connect()
      } else ws.send('ping')
    }

    connect()
    const beat = setInterval(check, BEAT)
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('online', wake)
    return () => {
      over = true
      clearTimeout(retry)
      clearInterval(beat)
      document.removeEventListener('visibilitychange', wake)
      window.removeEventListener('online', wake)
      drop(socket.current)
    }
  }, [code, token, name, send])

  return { room, status, send }
}

function drop(ws: WebSocket | undefined) {
  if (!ws) return
  ws.onopen = ws.onmessage = ws.onclose = null
  ws.close()
}
