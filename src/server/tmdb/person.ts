import { z } from 'zod'

import { requestTmdb, type Session } from './client'
import {
  appendFor,
  DAY,
  departmentName,
  image,
  jobName,
  kindOf,
  type ListedTitle,
  listed,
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
  combined_credits: credits,
  translations: translations.optional(),
})

const KNOWN_FOR_SHOWN = 5

export type Person = Awaited<ReturnType<typeof fetchPerson>>
type PersonCredit = ListedTitle & { role: string | null }

export async function fetchPerson(id: number, session: Session) {
  const person = await requestTmdb({
    path: `/person/${id}`,
    params: { append_to_response: appendFor(session, 'combined_credits') },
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
