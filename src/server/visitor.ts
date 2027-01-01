import {
  getRequestHeader,
  setResponseStatus,
} from '@tanstack/react-start/server'

import { networkOf } from '@/lib/network'

/** Whom a rate limit counts: the visitor's address or network. */
export const visitor = () =>
  networkOf(getRequestHeader('cf-connecting-ip') ?? 'local')

/** False when this visitor wants too many answers that each cost several questions to TMDB. */
export async function mayLookUp() {
  const { env } = await import('cloudflare:workers')
  return (await env.LOOKUP.limit({ key: visitor() })).success
}

/** Ends the request with "too many requests", not with the status of a fault. */
export function refuse(message: string): never {
  setResponseStatus(429)
  throw new Error(message)
}
