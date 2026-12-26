import { createServerFn } from '@tanstack/react-start'
import { getRequestHeader } from '@tanstack/react-start/server'

import { CODE_LENGTH, CODE_LETTERS, roomCode } from '@/lib/room'
import { readSettings } from '../settings'
import { getSource } from '../source'

const ATTEMPTS = 5

/** A new empty room, or null when this address made too many. */
export const createRoom = createServerFn({ method: 'POST' }).handler(
  async () => {
    const { env, exports } = await import('cloudflare:workers')
    const { success } = await env.ROOM_CREATION.limit({ key: visitor() })
    if (!success) return null
    const { region } = readSettings()
    for (let i = 0; i < ATTEMPTS; i++) {
      const code = randomCode()
      if (await exports.Room.getByName(code).create(region)) return code
    }
    return null
  },
)

/** What the page needs before joining; null when there is no such room. */
export const getRoom = createServerFn({ method: 'GET' })
  .validator(roomCode)
  .handler(async ({ data: code }) => {
    const { env, exports } = await import('cloudflare:workers')
    // Slows down guessing codes.
    const { success } = await env.ROOM_ENTRY.limit({ key: visitor() })
    if (!success) return null
    const region = await exports.Room.getByName(code).region()
    if (!region) return null
    return {
      code,
      available: await (await getSource()).services(region),
      services: readSettings().services,
    }
  })

const visitor = () => getRequestHeader('cf-connecting-ip') ?? 'local'

function randomCode() {
  // 252 is the largest multiple of 28 letters in a byte, so no letter is likelier.
  let code = ''
  while (code.length < CODE_LENGTH) {
    const [byte] = crypto.getRandomValues(new Uint8Array(1))
    if (byte < 252) code += CODE_LETTERS[byte % CODE_LETTERS.length]
  }
  return code
}
