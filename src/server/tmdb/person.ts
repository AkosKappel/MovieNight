import { z } from 'zod'

import { requestTmdb, type Session, TmdbError } from './client'
import {
  appendFor,
  DAY,
  departmentName,
  externalIds,
  image,
  jobName,
  kindOf,
  type ListedTitle,
  linksOf,
  listed,
  picture,
  pictures,
  readable,
  toListed,
  translations,
} from './shared'

const credits = z.object({
  cast: z.array(listed.extend({ character: z.string().nullish() })),
  crew: z.array(listed.extend({ job: z.string(), department: z.string() })),
})

const personResponse = z.object({
  id: z.number(),
  name: z.string(),
  biography: z.string().nullish(),
  birthday: z.string().nullish(),
  deathday: z.string().nullish(),
  place_of_birth: z.string().nullish(),
  known_for_department: z.string().nullish(),
  profile_path: image,
  also_known_as: z.array(z.string()),
  homepage: z.string().nullish(),
  external_ids: externalIds,
  images: z.object({ profiles: z.array(picture) }),
  combined_credits: credits,
  translations: translations.optional(),
})

const KNOWN_FOR_SHOWN = 5
const PHOTOS_SHOWN = 24

export type Person = Awaited<ReturnType<typeof fetchPerson>>
type PersonCredit = ListedTitle & { role: string | null }

export async function fetchPerson(id: number, session: Session) {
  const person = await requestTmdb({
    path: `/person/${id}`,
    params: {
      append_to_response: appendFor(
        session,
        'combined_credits,external_ids,images',
      ),
    },
    schema: personResponse,
    cacheSeconds: 7 * DAY,
    session,
  })
  const acting = person.combined_credits.cast.map((entry) => ({
    ...entry,
    department: 'Acting',
    role: entry.character || null,
  }))
  const crew = person.combined_credits.crew.map((entry) => ({
    ...entry,
    role: jobName(entry.job),
  }))
  const entries = await readable(
    [...acting, ...crew],
    session,
    async (english) => {
      const { cast, crew } = await requestTmdb({
        path: `/person/${id}/combined_credits`,
        schema: credits,
        cacheSeconds: 7 * DAY,
        session: english,
      })
      return [...cast, ...crew]
    },
  )
  const all = entries.flatMap((entry) => {
    const kind = kindOf(entry.media_type)
    return kind
      ? {
          department: entry.department,
          votes: entry.vote_count ?? 0,
          credit: { ...toListed(kind, entry), role: entry.role },
        }
      : []
  })

  // What a person is known for: their usual work, by how many people rated it.
  const main = person.known_for_department ?? 'Acting'
  const knownFor = mergeRoles(
    all
      .filter((entry) => entry.department === main && entry.credit.poster)
      .sort((a, b) => b.votes - a.votes)
      .map((entry) => entry.credit),
  ).slice(0, KNOWN_FOR_SHOWN)

  return {
    id: person.id,
    name: person.name,
    biography:
      person.biography ||
      person.translations?.translations.find(
        (entry) => entry.iso_639_1 === 'en',
      )?.data.biography ||
      null,
    born: person.birthday || null,
    died: person.deathday || null,
    birthplace: person.place_of_birth || null,
    department:
      person.known_for_department &&
      departmentName(person.known_for_department),
    photo: person.profile_path,
    otherNames: person.also_known_as,
    links: linksOf('name', person.homepage, person.external_ids),
    photos: pictures(person.images.profiles, PHOTOS_SHOWN),
    knownFor,
    credits: [...Map.groupBy(all, (entry) => entry.department)]
      .sort(
        ([a, listA], [b, listB]) =>
          Number(b === main) - Number(a === main) ||
          listB.length - listA.length,
      )
      .map(([department, entries]) => ({
        department: departmentName(department),
        // Unreleased titles have no year and come first.
        titles: mergeRoles(entries.map((entry) => entry.credit)).sort(
          (a, b) => (b.year ?? 9999) - (a.year ?? 9999),
        ),
      })),
  }
}

/** A film that is not out yet. */
export type ComingFilm = ListedTitle & { date: string }

const filmCredits = z.object({
  cast: z.array(listed.extend({ character: z.string().nullish() })),
  crew: z.array(listed.extend({ job: z.string() })),
})
/** Films someone plays in or directs. Old footage of them is no new work. */
const ownFilms = ({ cast, crew }: z.output<typeof filmCredits>) => [
  ...cast.filter(({ character }) => !character?.includes('archive footage')),
  ...crew.filter(({ job }) => job === 'Director'),
]

/**
 * Name, picture and the films to come, or null for someone TMDB no longer has. The dates are
 * those of the first release anywhere: the ones of a country would cost a request per film.
 */
export async function fetchFollowed(
  id: number,
  session: Session,
  now = new Date(),
) {
  const today = now.toISOString().slice(0, 10)
  try {
    const { name, profile_path, movie_credits } = await requestTmdb({
      path: `/person/${id}`,
      params: { append_to_response: 'movie_credits' },
      schema: z.object({
        name: z.string(),
        profile_path: image,
        movie_credits: filmCredits,
      }),
      cacheSeconds: DAY,
      session,
    })
    const coming = ownFilms(movie_credits).filter(
      ({ release_date }) => release_date && release_date >= today,
    )
    const films = await readable(coming, session, async (english) =>
      ownFilms(
        await requestTmdb({
          path: `/person/${id}/movie_credits`,
          schema: filmCredits,
          cacheSeconds: DAY,
          session: english,
        }),
      ),
    )
    // Who directs and plays has two entries.
    const byId = new Map(films.map((film) => [film.id, film]))
    return {
      ...{ name, photo: profile_path },
      films: [...byId.values()].map(
        (film): ComingFilm => ({
          ...toListed('film', film),
          date: film.release_date ?? '',
        }),
      ),
    }
  } catch (error) {
    if (error instanceof TmdbError && error.code === 'not_found') return null
    throw error
  }
}

/** One entry per title with all roles in it. */
function mergeRoles(credits: PersonCredit[]) {
  const titles = new Map<string, PersonCredit>()
  for (const credit of credits) {
    const key = `${credit.kind}${credit.id}`
    const known = titles.get(key)
    if (!known) titles.set(key, { ...credit })
    else if (credit.role && !known.role?.split(', ').includes(credit.role)) {
      known.role = known.role ? `${known.role}, ${credit.role}` : credit.role
    }
  }
  return [...titles.values()]
}

/** People looked up most right now, or those who match a name. */
export async function fetchPeople(
  query: string | undefined,
  page: number,
  session: Session,
) {
  const answer = await requestTmdb({
    path: query ? '/search/person' : '/person/popular',
    params: { page: String(page), ...(query && { query }) },
    schema: z.object({
      total_pages: z.number(),
      results: z.array(
        z.object({
          id: z.number(),
          name: z.string(),
          known_for_department: z.string().nullish(),
          profile_path: image,
          known_for: z
            .array(
              z.object({
                title: z.string().optional(),
                name: z.string().optional(),
              }),
            )
            .optional(),
        }),
      ),
    }),
    cacheSeconds: DAY,
    session,
  })
  return {
    people: answer.results.map((person) => ({
      id: person.id,
      name: person.name,
      photo: person.profile_path,
      role:
        person.known_for?.[0]?.title ??
        person.known_for?.[0]?.name ??
        (person.known_for_department
          ? departmentName(person.known_for_department)
          : null),
    })),
    hasMore: page < answer.total_pages,
  }
}
