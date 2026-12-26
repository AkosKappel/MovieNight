import type { z } from 'zod'

import type { Locale } from '@/paraglide/runtime.js'

export type TmdbErrorCode = 'not_found' | 'rate_limited' | 'upstream'

export class TmdbError extends Error {
  constructor(
    readonly code: TmdbErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options)
    this.name = 'TmdbError'
  }
}

/** What every request to TMDB needs: the token, and the language of titles and texts. */
export interface Session {
  token: string
  locale: Locale
}

const languages: Record<Locale, string> = {
  en: 'en-US',
  sk: 'sk-SK',
  hu: 'hu-HU',
}

export interface TmdbRequest<Schema extends z.ZodType> {
  /** Path below /3, such as `/movie/1`. */
  path: string
  params?: Record<string, string>
  schema: Schema
  /** How long Cloudflare keeps a successful answer. */
  cacheSeconds: number
  session: Session
}

const TIMEOUT_MS = 8_000
const MAX_RETRY_WAIT_MS = 2_000

export async function requestTmdb<Schema extends z.ZodType>({
  path,
  params,
  schema,
  cacheSeconds,
  session,
}: TmdbRequest<Schema>): Promise<z.output<Schema>> {
  const url = `https://api.themoviedb.org/3${path}?${new URLSearchParams({ language: languages[session.locale], ...params })}`
  const send = () => fetchOnce(url, path, session.token, cacheSeconds)

  let response = await send()
  if (response.status === 429) {
    await response.body?.cancel()
    await wait(retryDelay(response))
    response = await send()
  }

  if (!response.ok) {
    await response.body?.cancel()
    if (response.status === 404) {
      throw new TmdbError('not_found', `TMDB has nothing at ${path}`)
    }
    if (response.status === 429) {
      throw new TmdbError('rate_limited', `TMDB is still limiting ${path}`)
    }
    throw new TmdbError(
      'upstream',
      `TMDB answered ${response.status} for ${path}`,
    )
  }

  try {
    return schema.parse(await response.json())
  } catch (cause) {
    throw new TmdbError('upstream', `Unexpected TMDB answer for ${path}`, {
      cause,
    })
  }
}

async function fetchOnce(
  url: string,
  path: string,
  token: string,
  cacheSeconds: number,
) {
  // `cf` is Cloudflare's addition to fetch. Failures are never cached.
  const init: RequestInit & { cf: object } = {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cf: {
      cacheEverything: true,
      cacheTtlByStatus: { '200-299': cacheSeconds, '300-599': 0 },
    },
  }
  try {
    return await fetch(url, init)
  } catch (cause) {
    throw new TmdbError('upstream', `TMDB did not answer for ${path}`, {
      cause,
    })
  }
}

function retryDelay(response: Response) {
  const seconds = Number(response.headers.get('Retry-After'))
  return seconds > 0 ? Math.min(seconds * 1000, MAX_RETRY_WAIT_MS) : 1_000
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
