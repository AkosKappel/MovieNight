import { z } from 'zod'

import { m } from '@/paraglide/messages.js'
import type { Kind } from './browse'

/** What can be different about a title that is otherwise like another. */
export const changes = {
  shorter: m.like_shorter,
  newer: m.like_newer,
  older: m.like_older,
  lighter: m.like_lighter,
  hidden: m.like_hidden,
  mine: m.like_mine,
}
export type Change = keyof typeof changes
export const changeNames = Object.keys(changes) as [Change, ...Change[]]

export const likeSearch = z.object({
  but: z.array(z.enum(changeNames)).max(6).optional().catch(undefined),
})

/** TMDB lacks the length of most shows. */
export const offeredFor = (kind: Kind, runtime: number | null) =>
  changeNames.filter(
    (name) => name !== 'shorter' || (kind === 'film' && runtime),
  )

/** Switches a change; newer and older cannot both be. */
export function toggled(but: Change[], change: Change) {
  if (but.includes(change)) return but.filter((one) => one !== change)
  const opposite =
    change === 'newer' ? 'older' : change === 'older' ? 'newer' : null
  return [...but.filter((one) => one !== opposite), change]
}
