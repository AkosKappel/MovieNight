import { z } from 'zod'

import type { Kind } from './browse'

/** One side of a comparison, in the address as "film-949" or "person-1158". */
export interface Compared {
  kind: Kind | 'person'
  id: number
}

const side = z
  .string()
  .regex(/^(film|tv|person)-[1-9]\d{0,9}$/)
  .optional()
  .catch(undefined)
export const compareSearch = z.object({ a: side, b: side })

export const sideName = ({ kind, id }: Compared) => `${kind}-${id}`
export function parseSide(text: string): Compared {
  const [kind, id] = text.split('-')
  return { kind: kind as Compared['kind'], id: Number(id) }
}

export const isPerson = ({ kind }: Compared) => kind === 'person'

/** A title and a person have nothing to compare. */
export const areComparable = (a: Compared, b: Compared) =>
  sideName(a) !== sideName(b) && isPerson(a) === isPerson(b)
