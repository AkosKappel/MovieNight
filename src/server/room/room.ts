import { DurableObject } from 'cloudflare:workers'

import {
  type ClientMessage,
  clientMessage,
  closed,
  MAX_MESSAGE,
  MAX_PEOPLE,
  ROOM_HOURS,
} from '@/lib/room'
import { getSource } from '../source'
import {
  act,
  combine,
  hostOf,
  join,
  minutesLeft,
  newRoom,
  nextAlarm,
  type RoomState,
  setAway,
  settle,
  snapshot,
  startVote,
  toStore,
} from './rules'

const HOUR = 60 * 60 * 1000
const MAX_SOCKETS = MAX_PEOPLE * 3
const FLOOD = { messages: 60, window: 10_000 }

/** One room: orders its events, keeps its state and tells every phone what it may see. */
export class Room extends DurableObject<Env> {
  #picking = false
  #messages = new WeakMap<WebSocket, { count: number; since: number }>()

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    // Answered without waking the room, so an idle room costs nothing.
    ctx.setWebSocketAutoResponse(
      new WebSocketRequestResponsePair('ping', 'pong'),
    )
  }

  // Read from storage each time: memory is lost whenever the room sleeps.
  get #state() {
    return this.ctx.storage.kv.get<RoomState>('state')
  }

  /** False if a room with this code exists. */
  async create(region: string) {
    if (this.#state) return false
    await this.#save(newRoom(region, Date.now() + ROOM_HOURS * HOUR))
    return true
  }

  region() {
    return this.#state?.region
  }

  async fetch() {
    const { 0: client, 1: server } = new WebSocketPair()
    const refusal = !this.#state
      ? closed.gone
      : this.ctx.getWebSockets().length >= MAX_SOCKETS
        ? closed.full
        : undefined
    if (refusal) {
      // A browser cannot read the status of a refused connection, only a close code.
      server.accept()
      server.close(refusal)
    } else {
      this.ctx.acceptWebSocket(server)
    }
    return new Response(null, { status: 101, webSocket: client })
  }

  async webSocketMessage(socket: WebSocket, data: string | ArrayBuffer) {
    const state = this.#state
    if (!state) return socket.close(closed.gone)
    if (this.#isFlood(socket)) return socket.close(closed.flood)
    const message = parse(data)
    if (!message) return
    const now = Date.now()

    const seat = seatOf(socket)
    if (message.type === 'join') {
      // One seat for each connection, else one phone could fill the room.
      if (seat) return
      const joined = join(state, message, now)
      if (!joined) return socket.close(closed.full)
      socket.serializeAttachment(joined[1])
      return this.#save(joined[0])
    }
    if (!seat) return
    if (message.type === 'start') return this.#start(state, seat)
    await this.#save(act(state, seat, message, now))
    if (message.type === 'leave') socket.close(1000)
  }

  async webSocketClose(socket: WebSocket) {
    const state = this.#state
    const seat = seatOf(socket)
    if (!state || !seat) return
    const stillHere = this.ctx
      .getWebSockets()
      .some(
        (other) =>
          other !== socket &&
          other.readyState === WebSocket.OPEN &&
          seatOf(other) === seat,
      )
    if (!stillHere) await this.#save(setAway(state, seat, Date.now()))
  }

  async alarm() {
    const state = this.#state
    if (!state) return
    if (Date.now() < state.expires) {
      return this.#save(settle(state, Date.now()))
    }
    await this.#end()
  }

  async #end() {
    for (const socket of this.ctx.getWebSockets()) socket.close(closed.gone)
    await this.ctx.storage.deleteAll()
  }

  async #start(state: RoomState, seat: string) {
    const now = Date.now()
    if (this.#picking || state.phase !== 'lobby') return
    if (state.people.length < 2 || hostOf(state, now) !== seat) return
    this.#picking = true
    this.#tell(state)
    let pool: Awaited<ReturnType<typeof this.findFilms>> | undefined
    try {
      pool = await this.findFilms(state, now)
    } catch (error) {
      console.error('Films for a room failed', error)
    }
    this.#picking = false
    // Others may have joined or left while TMDB was answering.
    const current = this.#state
    if (current?.phase !== 'lobby') return
    await this.#save(
      pool
        ? startVote(
            current,
            pool,
            crypto.getRandomValues(new Int32Array(1))[0],
            new Date().getFullYear(),
          )
        : { ...current, problem: 'failed' },
    )
  }

  private async findFilms({ people, region }: RoomState, now: number) {
    const { end, services, vetoes } = combine(people)
    // Only the numbers are kept, so the language does not matter here.
    const source = await getSource('en')
    const minutes = minutesLeft(end, now)
    return (await source.evening({ minutes, services, vetoes }, region)).pool
  }

  async #save(state: RoomState) {
    const { storage } = this.ctx
    // Every write counts towards the daily limit, so nothing is stored twice.
    const stored = toStore(this.#state, state)
    if (stored === 'over') return this.#end()
    if (stored) storage.kv.put('state', stored)
    const alarm = nextAlarm(state, Date.now())
    if ((await storage.getAlarm()) !== alarm) await storage.setAlarm(alarm)
    this.#tell(state)
  }

  #tell(state: RoomState) {
    const now = Date.now()
    for (const socket of this.ctx.getWebSockets()) {
      const seat = seatOf(socket)
      const view = seat && snapshot(state, seat, now, this.#picking)
      if (view && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(view))
      }
    }
  }

  #isFlood(socket: WebSocket) {
    const now = Date.now()
    const seen = this.#messages.get(socket)
    if (!seen || now - seen.since > FLOOD.window) {
      this.#messages.set(socket, { count: 1, since: now })
      return false
    }
    seen.count++
    return seen.count > FLOOD.messages
  }
}

const seatOf = (socket: WebSocket): string | null =>
  socket.deserializeAttachment()

function parse(data: string | ArrayBuffer): ClientMessage | undefined {
  if (typeof data !== 'string' || data.length > MAX_MESSAGE) return undefined
  try {
    return clientMessage.safeParse(JSON.parse(data)).data
  } catch {
    return undefined
  }
}
