import type { Kind } from '@/lib/browse'
import type { Facts } from '@/server/tmdb/facts'
import type { ComingFilm } from '@/server/tmdb/person'
import type { ListedTitle } from '@/server/tmdb/shared'

/** Films and shows have separate numbers at TMDB, so the kind is part of the key. */
export type Key = `${Kind}-${number}`

export const keyOf = ({ kind, id }: { kind: Kind; id: number }): Key =>
  `${kind}-${id}`

export function refOf(key: Key) {
  const [kind, id] = key.split('-')
  return { kind: kind as Kind, id: Number(id) }
}

/** A copy of TMDB's data. Until the facts have arrived, only what a card shows. */
export type StoredTitle = ListedTitle &
  Partial<Facts> & {
    key: Key
    /** 0 while the facts are missing. */
    fetchedAt: number
    locale?: string
  }

export interface Entry {
  key: Key
  watchlistedAt?: string
  /** From 1 to 10, as at TMDB. */
  rating?: number
  favouriteAt?: string
  /** "Not tonight": left out of suggestions until this day. */
  hiddenUntil?: string
}

/** Someone the user follows, with a copy of what TMDB says of them. */
export interface FollowedPerson {
  id: number
  followedAt: string
  /** Empty until it is fetched, such as after opening a saved copy. */
  name: string
  photo: string | null
  /** Their films that are not out yet, as of the last look. */
  films: ComingFilm[]
  /** 0 while the copy is missing. */
  fetchedAt: number
  /** Language of the films' titles. Missing until the films are fetched. */
  locale?: string
}

export interface Viewing {
  id: string
  key: Key
  /** Such as "2026-12-26", or null when the day is not known. */
  date: string | null
  note: string
}

export interface Collection {
  id: string
  name: string
  createdAt: string
  /** In the user's order. */
  titles: Key[]
}

/** The episodes seen of a show, by season. */
export interface SeenEpisodes {
  key: Key
  seasons: Record<number, number[]>
  updatedAt: string
}

export interface Library {
  titles: Map<Key, StoredTitle>
  entries: Map<Key, Entry>
  viewings: Map<Key, Viewing[]>
  episodes: Map<Key, SeenEpisodes>
  collections: Collection[]
  /** The latest one followed first. */
  people: FollowedPerson[]
}
