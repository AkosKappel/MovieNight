import {
  getRequestHeader,
  setResponseStatus,
} from '@tanstack/react-start/server'

/** Whom a rate limit counts: the visitor's address. */
export const visitor = () => getRequestHeader('cf-connecting-ip') ?? 'local'

/** Ends the request with "too many requests", not with the status of a fault. */
export function refuse(message: string): never {
  setResponseStatus(429)
  throw new Error(message)
}
