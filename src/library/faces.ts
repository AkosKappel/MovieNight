import type { Key, Library, StoredTitle } from './types'

export const hasSeen = (library: Library, key: Key) =>
  library.viewings.has(key) || library.episodes.has(key)

const known = new WeakMap<Library, Map<number, StoredTitle[]>>()

/** The titles seen with each person, those with their largest part first. */
function facesIn(library: Library) {
  const faces = known.get(library)
  if (faces) return faces
  const parts = [...library.titles.values()]
    .filter(({ key }) => hasSeen(library, key))
    .flatMap((title) => [
      ...(title.makers ?? []).map(({ id }) => ({ id, place: 0, title })),
      ...(title.cast ?? []).map((id, place) => ({ id, place, title })),
    ])
    .sort((a, b) => a.place - b.place)
  const found = new Map(
    [...Map.groupBy(parts, ({ id }) => id)].map(([id, all]) => [
      id,
      [...new Set(all.map(({ title }) => title))],
    ]),
  )
  known.set(library, found)
  return found
}

/** Where the user knows a person from, apart from the title they are looking at. */
export const seenWith = (library: Library, person: number, except?: Key) =>
  (facesIn(library).get(person) ?? []).filter(({ key }) => key !== except)
