import { z } from 'zod'

import type { Kind } from '@/lib/browse'
import type { Change } from '@/lib/like'
import { requestTmdb, type Session } from './client'
import { fetchFilm } from './film'
import { DAY, type ListedTitle, listed, readable, toListed } from './shared'
import { fetchShow } from './show'

export interface LikeRequest {
  kind: Kind
  id: number
  changes: Change[]
  services: number[]
  region: string
}
/** What a title is about, and how long and how old it is. */
export interface Model {
  year: number | null
  runtime: number | null
  genres: number[]
}

const THEMES = 10
const SHOWN = 40
const NOTED = 2
/** Themes that say how a film was made and not what it is like. */
const TECHNICAL = new Set([
  ...[818, 9663, 9672, 9714, 9717, 9675, 179430, 179431, 207928, 11322],
])
/** Even a theme of two films says no more than one of this many. */
const RAREST = 100
const NOTICEABLY_SHORTER = 15
const COMEDY = 35
const FAMILY = 10751
const ANIMATION = 16
const DARK: Record<Kind, number[]> = {
  film: [27, 53, 10752],
  tv: [10768, 9648],
}

/** The changes as conditions of TMDB's discover endpoint. */
export function changeParams(
  { kind, changes, services, region }: Omit<LikeRequest, 'id'>,
  { year, runtime }: Model,
) {
  const date = kind === 'film' ? 'primary_release_date' : 'first_air_date'
  const params: Record<string, string> = {
    ...{ include_adult: 'false', sort_by: 'vote_count.desc' },
    'vote_count.gte': '50',
  }
  if (changes.includes('shorter') && runtime) {
    params['with_runtime.gte'] = '40'
    params['with_runtime.lte'] = String(runtime - NOTICEABLY_SHORTER)
  }
  if (changes.includes('newer') && year) {
    params[`${date}.gte`] = `${year + 1}-01-01`
  }
  if (changes.includes('older') && year) {
    params[`${date}.lte`] = `${year - 1}-12-31`
  }
  if (changes.includes('lighter')) {
    params.with_genres = [COMEDY, FAMILY, ANIMATION].join('|')
    params.without_genres = DARK[kind].join()
  }
  if (changes.includes('hidden')) {
    params['vote_count.lte'] = kind === 'film' ? '1500' : '400'
    params['vote_average.gte'] = '6.5'
  }
  if (changes.includes('mine') && services.length > 0) {
    params.watch_region = region
    params.with_watch_providers = services.join('|')
    params.with_watch_monetization_types = 'flatrate|free|ads'
  }
  return params
}

const entry = listed.extend({ genre_ids: z.array(z.number()) })
type Entry = z.output<typeof entry>
export interface Theme {
  name: string | null
  /** How many titles share it. */
  total: number
  results: Entry[]
}

/** The more themes two titles share, and the rarer these are, the closer they are. */
export function rankByThemes(id: number, model: Model, themes: Theme[]) {
  const found = new Map<
    number,
    { entry: Entry; score: number; shared: { name: string; weight: number }[] }
  >()
  for (const { name, total, results } of themes) {
    const weight = name ? 1 / Math.log2(Math.max(total, RAREST)) : 0
    for (const entry of results) {
      if (entry.id === id) continue
      const known = found.get(entry.id) ?? { entry, score: 0, shared: [] }
      known.score += weight
      if (name) known.shared.push({ name, weight })
      found.set(entry.id, known)
    }
  }
  return [...found.values()]
    .map(({ entry, score, shared }) => {
      const genres = entry.genre_ids.filter((one) => model.genres.includes(one))
      const likeness = genres.length / Math.max(model.genres.length, 1)
      return {
        entry,
        score: (score + 0.02) * (0.25 + likeness) * (entry.vote_average ?? 5),
        shared: shared
          .toSorted((a, b) => b.weight - a.weight)
          .slice(0, NOTED)
          .map(({ name }) => name),
      }
    })
    .sort((a, b) => b.score - a.score)
}

/** Titles with the same themes, changed in what the visitor asked for. */
export async function fetchLike(request: LikeRequest, session: Session) {
  const { kind, id, region } = request
  const title = await (kind === 'film' ? fetchFilm : fetchShow)(
    id,
    region,
    session,
  )
  const model = {
    year: title.year,
    runtime: title.runtime,
    genres: title.genres.map(({ id }) => id),
  }
  const params = changeParams(request, model)
  const discover = (more: Record<string, string>, session: Session) =>
    requestTmdb({
      path: `/discover/${kind === 'film' ? 'movie' : 'tv'}`,
      params: { ...params, ...more },
      schema: z.object({ results: z.array(entry), total_results: z.number() }),
      cacheSeconds: DAY,
      session,
    })
  const themes = title.details.keywords
    .filter(({ id }) => !TECHNICAL.has(id))
    .slice(0, THEMES)
  const questions = [
    ...themes.map(({ id, name }) => ({
      name,
      more: { with_keywords: `${id}` },
    })),
    // Without themes, or with rare ones, the genres have to do.
    ...(params.with_genres
      ? []
      : [{ name: null, more: { with_genres: model.genres.join() } }]),
  ]
  const ask = (session: Session) =>
    Promise.all(
      questions.map(async ({ name, more }): Promise<Theme> => {
        const { results, total_results } = await discover(more, session)
        return { name, total: total_results, results }
      }),
    )
  const ranked = rankByThemes(id, model, await ask(session)).slice(0, SHOWN)
  const named = await readable(
    ranked.map(({ entry }) => entry),
    session,
    async (english) => (await ask(english)).flatMap(({ results }) => results),
  )
  return {
    title: {
      ...{ kind, id, title: title.title, poster: title.poster },
      ...{ year: title.year, runtime: title.runtime, rating: title.rating },
    },
    titles: named.map((entry, i): ListedTitle & { shared: string[] } => ({
      ...toListed(kind, entry),
      shared: ranked[i].shared,
    })),
  }
}
