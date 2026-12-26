import { z } from 'zod'

import type { Step } from '@/lib/degrees'
import { requestTmdb, type Session } from './client'
import { DAY, image, listed, readable, toListed } from './shared'

export type StepRef = Pick<Step, 'type' | 'id'>

const LINKS = 80
const DOCUMENTARY = 99

/** Interviews and archive footage would join everyone to everyone. */
const isRole = (character: string | null | undefined) =>
  !/\b(self|himself|herself|archive)\b/i.test(character ?? '')

const roles = z.object({
  cast: z.array(
    listed.extend({
      character: z.string().nullish(),
      genre_ids: z.array(z.number()),
    }),
  ),
})

/** One step of the puzzle and where it can lead: the films of a person or the cast of a film. */
export async function fetchStep(
  { type, id }: StepRef,
  session: Session,
): Promise<{ step: Step; links: Step[] }> {
  if (type === 'person') {
    const person = await requestTmdb({
      path: `/person/${id}`,
      params: { append_to_response: 'movie_credits' },
      schema: z.object({
        name: z.string(),
        profile_path: image,
        movie_credits: roles,
      }),
      cacheSeconds: 7 * DAY,
      session,
    })
    const films = await readable(
      person.movie_credits.cast,
      session,
      async (english) =>
        (
          await requestTmdb({
            path: `/person/${id}/movie_credits`,
            schema: roles,
            cacheSeconds: 7 * DAY,
            session: english,
          })
        ).cast,
    )
    const known = films
      .filter(
        ({ character, genre_ids }) =>
          isRole(character) && !genre_ids.includes(DOCUMENTARY),
      )
      .sort((a, b) => (b.vote_count ?? 0) - (a.vote_count ?? 0))
      .map((film) => toListed('film', film))
    return {
      step: { type, id, name: person.name, image: person.profile_path },
      links: [...new Map(known.map((film) => [film.id, film])).values()]
        .slice(0, LINKS)
        .map(({ id, title, year, poster }) => ({
          ...{ type: 'film', id, name: title, year, image: poster },
        })),
    }
  }
  const film = await requestTmdb({
    path: `/movie/${id}`,
    params: { append_to_response: 'credits' },
    schema: listed.extend({
      credits: z.object({
        cast: z.array(
          z.object({
            id: z.number(),
            name: z.string(),
            character: z.string().nullish(),
            profile_path: image,
          }),
        ),
      }),
    }),
    cacheSeconds: 7 * DAY,
    session,
  })
  const { title, year, poster } = toListed('film', film)
  const cast = film.credits.cast.filter(({ character }) => isRole(character))
  return {
    step: { type, id, name: title, year, image: poster },
    links: [...new Map(cast.map((one) => [one.id, one])).values()]
      .slice(0, LINKS)
      .map(({ id, name, profile_path }) => ({
        ...{ type: 'person', id, name, image: profile_path },
      })),
  }
}
