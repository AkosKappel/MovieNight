import { env, exports } from 'cloudflare:workers'
import handler, { createServerEntry } from '@tanstack/react-start/server-entry'

import { networkOf } from '@/lib/network'
import { roomCode } from '@/lib/room'
import { securityHeaders } from '@/lib/security-headers'
import { paraglideMiddleware } from '@/paraglide/server.js'

export { Room } from '@/server/room/room'

const socketPath = /^\/rooms\/([^/]+)\/socket$/

// Every request runs in its language, so pages rendered here match the browser.
export default createServerEntry({
  fetch: (request, options) => {
    const code = socketPath.exec(new URL(request.url).pathname)?.[1]
    if (code) return openSocket(request, code)
    return withHeaders(
      paraglideMiddleware(request, () => handler.fetch(request, options)),
    )
  },
})

async function withHeaders(answer: Promise<Response>) {
  const { body, status, statusText, headers } = await answer
  const all = new Headers(headers)
  for (const [name, value] of Object.entries(securityHeaders)) {
    all.set(name, value)
  }
  return new Response(body, { status, statusText, headers: all })
}

async function openSocket(request: Request, text: string) {
  const { origin, host } = new URL(request.url)
  const code = roomCode.safeParse(text).data
  if (!code) return new Response(null, { status: 404 })
  if (request.headers.get('Upgrade') !== 'websocket') {
    return new Response(null, { status: 426 })
  }
  // Other websites must not open rooms in a visitor's browser.
  const from = request.headers.get('Origin')
  if (from !== origin && from !== `https://${host}`) {
    return new Response(null, { status: 403 })
  }
  const { success } = await env.ROOM_ENTRY.limit({
    key: networkOf(request.headers.get('CF-Connecting-IP') ?? 'local'),
  })
  if (!success) return new Response(null, { status: 429 })
  return exports.Room.getByName(code).fetch(request)
}
