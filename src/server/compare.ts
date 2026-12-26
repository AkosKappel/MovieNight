import { areComparable, type Compared, isPerson } from '@/lib/compare'
import type { Source } from './source'
import type { ListedTitle } from './tmdb/shared'

export type Comparison = Awaited<ReturnType<typeof compare>>
export type Side = Awaited<ReturnType<typeof sideOf>>

/** Titles or people side by side, and what joins them once there are two. */
export async function compare(
  source: Source,
  a: Compared,
  b: Compared | undefined,
  region: string,
) {
  const refs = b && areComparable(a, b) ? [a, b] : [a]
  const [sides, people, titles] = await Promise.all([
    Promise.all(refs.map((ref) => sideOf(source, ref, region))),
    refs.length === 2 && !isPerson(a) ? sharedPeople(source, refs) : null,
    refs.length === 2 && isPerson(a) ? sharedTitles(source, refs) : null,
  ])
  return { sides, people, titles }
}

async function sideOf(source: Source, { kind, id }: Compared, region: string) {
  if (kind === 'person') {
    const person = await source.person(id)
    return {
      ...{ kind, id, name: person.name, image: person.photo },
      /** People have no colours of their own; their best-known work lends them. */
      poster: person.knownFor[0]?.poster ?? null,
      ...{ department: person.department, birthplace: person.birthplace },
      ...{ born: person.born, died: person.died },
      ...figuresOf(person.credits),
    }
  }
  const title = await (kind === 'film'
    ? source.film(id, region)
    : source.show(id, region))
  return {
    ...{ kind: title.kind, id, name: title.title, image: title.poster },
    ...{ poster: title.poster, year: title.year, rating: title.rating },
    ...{ runtime: title.runtime, certification: title.certification },
    genres: title.genres.map(({ id }) => id),
    countries: title.details.countries,
    makers: title.crew.slice(0, 1).map(({ name }) => name),
    streams: title.availability?.stream.map(({ name }) => name) ?? [],
    budget: title.kind === 'film' ? title.budget : null,
    revenue: title.kind === 'film' ? title.revenue : null,
    endYear: title.kind === 'tv' ? title.endYear : null,
    episodes: title.kind === 'tv' ? title.episodes : null,
  }
}

/** Everyone in both credits with what they did, in the order of the first cast. */
async function sharedPeople(source: Source, refs: Compared[]) {
  const [first, second] = await Promise.all(
    refs.map(async ({ kind, id }) => {
      if (kind === 'person') throw new Error('A person has no cast')
      const { cast, crew } = await source.credits(kind, id)
      const all = [...cast, ...crew.flatMap(({ people }) => people)]
      return Map.groupBy(all, (person) => person.id)
    }),
  )
  const rolesIn = (credits: { role: string | null }[]) =>
    [...new Set(credits.flatMap(({ role }) => role ?? []))].join(', ')
  return [...first].flatMap(([id, credits]) => {
    const others = second.get(id)
    if (!others) return []
    const [{ name, photo }] = credits
    return { id, name, photo, roles: [rolesIn(credits), rolesIn(others)] }
  })
}

async function sharedTitles(source: Source, refs: Compared[]) {
  const [first, second] = await Promise.all(
    refs.map(async ({ id }) => rolesOf((await source.person(id)).credits)),
  )
  return [...first.values()]
    .flatMap(({ title, roles }) => {
      const other = second.get(`${title.kind}-${title.id}`)
      return other
        ? { title, roles: [roles.join(', '), other.roles.join(', ')] }
        : []
    })
    .sort(
      (a, b) =>
        Number(isAppearance(a.roles)) - Number(isAppearance(b.roles)) ||
        (b.title.year ?? 9999) - (a.title.year ?? 9999),
    )
}

/** Talk shows and old footage matter less than work done together. */
const isAppearance = (roles: string[]) =>
  roles.some((role) => /\b(self|himself|herself|archive)\b/i.test(role))

type PersonCredits = Awaited<ReturnType<Source['person']>>['credits']

function rolesOf(credits: PersonCredits) {
  const all = new Map<string, { title: ListedTitle; roles: string[] }>()
  for (const { role, ...title } of credits.flatMap(({ titles }) => titles)) {
    const key = `${title.kind}-${title.id}`
    const known = all.get(key) ?? { title, roles: [] }
    if (role) known.roles.push(role)
    all.set(key, known)
  }
  return all
}

function figuresOf(credits: PersonCredits) {
  const titles = [...rolesOf(credits).values()].map(({ title }) => title)
  const years = titles.flatMap(({ year }) => year ?? [])
  return {
    films: titles.filter(({ kind }) => kind === 'film').length,
    shows: titles.filter(({ kind }) => kind === 'tv').length,
    firstYear: years.length > 0 ? Math.min(...years) : null,
  }
}
