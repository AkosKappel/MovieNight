import { getRequestHeader } from '@tanstack/react-start/server'

/** Whom a rate limit counts: the visitor's address. */
export const visitor = () => getRequestHeader('cf-connecting-ip') ?? 'local'
