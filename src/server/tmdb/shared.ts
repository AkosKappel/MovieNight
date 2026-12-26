import { z } from 'zod'

import type { Kind } from '@/lib/browse'
import { m } from '@/paraglide/messages.js'
import type { Session } from './client'

export const DAY = 24 * 60 * 60
export const HOUR = 60 * 60

/** Becomes an address with a `{size}` to fill in, see src/lib/image.ts. */
export const image = z
  .string()
  .nullish()
  .transform((path) =>
    path ? `https://image.tmdb.org/t/p/{size}${path}` : null,
  )

export const picture = z.object({
  file_path: image,
  width: z.number(),
  height: z.number(),
})
export interface Picture {
  image: string
  width: number
  height: number
}
export const pictures = (
  list: z.output<typeof picture>[],
  count: number,
): Picture[] =>
  list
    .slice(0, count)
    .flatMap(({ file_path, width, height }) =>
      file_path ? { image: file_path, width, height } : [],
    )

export const genre = z.object({ id: z.number(), name: z.string() })

/** An entry of any TMDB list. Films have a title and a release date, shows a name and a first air date. */
export const listed = z.object({
  id: z.number(),
  media_type: z.string().optional(),
  title: z.string().optional(),
  name: z.string().optional(),
  overview: z.string().nullish(),
  poster_path: image,
  release_date: z.string().nullish(),
  first_air_date: z.string().nullish(),
  vote_average: z.number().optional(),
  vote_count: z.number().optional(),
})

export interface ListedTitle {
  kind: Kind
  id: number
  title: string
  year: number | null
  rating: number | null
  poster: string | null
}

export function toListed(
  kind: Kind,
  entry: z.output<typeof listed>,
): ListedTitle {
  return {
    kind,
    id: entry.id,
    title: entry.title ?? entry.name ?? 'Untitled',
    year: yearOf(entry.release_date || entry.first_air_date),
    rating: entry.vote_average || null,
    poster: entry.poster_path,
  }
}

/** TMDB answers with the original title when it has no translated one. */
const isReadable = (title: string | undefined) =>
  !title ||
  !/[^\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]/u.test(title)

type Entry = z.output<typeof listed>

/** Replaces titles in other scripts with the English ones, which costs a second request. */
export async function readable<T extends Entry>(
  entries: T[],
  session: Session,
  load: (english: Session) => Promise<Entry[]>,
): Promise<T[]> {
  if (
    session.locale === 'en' ||
    entries.every((entry) => isReadable(entry.title ?? entry.name))
  ) {
    return entries
  }
  const key = (entry: Entry) => `${entry.media_type}${entry.id}`
  const english = new Map(
    (await load({ ...session, locale: 'en' })).map((entry) => [
      key(entry),
      entry,
    ]),
  )
  return entries.map((entry) => {
    const known = english.get(key(entry))
    return !known || isReadable(entry.title ?? entry.name)
      ? entry
      : { ...entry, title: known.title, name: known.name }
  })
}

/** Appended to a title's request when the visitor does not read English. */
export const translations = z.object({
  translations: z.array(
    z.object({
      iso_639_1: z.string(),
      data: z.object({
        title: z.string().nullish(),
        name: z.string().nullish(),
        overview: z.string().nullish(),
        tagline: z.string().nullish(),
        biography: z.string().nullish(),
      }),
    }),
  ),
})

/** Title and texts of a film or show, in English where the translation is missing. */
export function textsOf(
  title: string,
  { overview, tagline }: { overview?: string | null; tagline?: string | null },
  translated: z.output<typeof translations> | undefined,
) {
  const english = translated?.translations.find(
    (entry) => entry.iso_639_1 === 'en',
  )?.data
  return {
    title: isReadable(title) ? title : english?.title || english?.name || title,
    overview: overview || english?.overview || null,
    tagline: tagline || english?.tagline || null,
  }
}

export const appendFor = ({ locale }: Session, parts: string) =>
  locale === 'en' ? parts : `${parts},translations`

const departments: Record<string, () => string> = {
  Acting: m.dept_acting,
  Directing: m.dept_directing,
  Writing: m.dept_writing,
  Production: m.dept_production,
  Camera: m.dept_camera,
  Editing: m.dept_editing,
  Sound: m.dept_sound,
  Art: m.dept_art,
  'Costume & Make-Up': m.dept_costume,
  'Visual Effects': m.dept_effects,
  Lighting: m.dept_lighting,
  Crew: m.dept_crew,
  Creator: m.dept_creator,
}
export const departmentName = (name: string) => departments[name]?.() ?? name

const jobs: Record<string, () => string> = {
  Director: m.job_director,
  Screenplay: m.job_screenplay,
  Writer: m.job_writer,
  Creator: m.dept_creator,
  Producer: m.job_producer,
  'Executive Producer': m.job_executive_producer,
  'Original Music Composer': m.job_composer,
  'Director of Photography': m.job_camera,
  Editor: m.job_editor,
  Novel: m.job_novel,
  Story: m.job_story,
  Characters: m.job_characters,
}
/** The common jobs are translated; TMDB has hundreds, in English only. */
export const jobName = (name: string) => jobs[name]?.() ?? name

export const kindOf = (mediaType: string | undefined): Kind | null =>
  mediaType === 'movie' ? 'film' : mediaType === 'tv' ? 'tv' : null

export function yearOf(date: string | null | undefined) {
  return date ? Number(date.slice(0, 4)) : null
}

export const videos = z.object({
  results: z.array(
    z.object({
      key: z.string(),
      name: z.string(),
      site: z.string(),
      type: z.string(),
      iso_639_1: z.string().nullish(),
      official: z.boolean(),
    }),
  ),
})

/** Videos in the visitor's language, and those everybody shares. */
export const videoLanguages = ({ locale }: Session) => ({
  include_video_language: `${locale},en,null`,
})

export function pickTrailer(
  { results }: z.output<typeof videos>,
  { locale }: Session,
): string | null {
  const trailers = results.filter(
    (video) => video.site === 'YouTube' && video.type === 'Trailer',
  )
  const pick =
    trailers.find((video) => video.official && video.iso_639_1 === locale) ??
    trailers.find((video) => video.official) ??
    trailers[0]
  return pick?.key ?? null
}

/** A studio or network. */
export const company = z.object({
  id: z.number(),
  name: z.string(),
  logo_path: image,
})
export const toCompany = (entry: z.output<typeof company>): Service => ({
  id: entry.id,
  name: entry.name,
  logo: entry.logo_path,
})

export const externalIds = z.object({
  imdb_id: z.string().nullish(),
  wikidata_id: z.string().nullish(),
  facebook_id: z.string().nullish(),
  instagram_id: z.string().nullish(),
  twitter_id: z.string().nullish(),
  youtube_id: z.string().nullish(),
  tiktok_id: z.string().nullish(),
})

export interface ExternalLink {
  /** Null for the official site, which has no name of its own. */
  name: string | null
  url: string
}

/** Pages about a title or person elsewhere. */
export function linksOf(
  kind: 'title' | 'name',
  homepage: string | null | undefined,
  ids: z.output<typeof externalIds>,
): ExternalLink[] {
  const link = (name: string, start: string, id: string | null | undefined) =>
    id ? [{ name, url: start + encodeURIComponent(id) }] : []
  return [
    // TMDB's users type this address, so anything but a web page is left out.
    ...(homepage && /^https?:\/\//.test(homepage)
      ? [{ name: null, url: homepage }]
      : []),
    ...link('IMDb', `https://www.imdb.com/${kind}/`, ids.imdb_id),
    ...link('Instagram', 'https://www.instagram.com/', ids.instagram_id),
    ...link('Facebook', 'https://www.facebook.com/', ids.facebook_id),
    ...link('X', 'https://x.com/', ids.twitter_id),
    ...link('TikTok', 'https://www.tiktok.com/@', ids.tiktok_id),
    ...link('Wikidata', 'https://www.wikidata.org/wiki/', ids.wikidata_id),
  ]
}

/** What the details of films and shows have in common. */
export const details = {
  homepage: z.string().nullish(),
  original_language: z.string(),
  origin_country: z.array(z.string()).nullish(),
  production_companies: z.array(company),
  status: z.string().nullish(),
  tagline: z.string().nullish(),
  external_ids: externalIds,
}

export function toDetails(
  title: z.output<z.ZodObject<typeof details>>,
  shownTitle: string,
  originalTitle: string,
  keywords: z.output<typeof genre>[],
) {
  return {
    originalTitle: originalTitle === shownTitle ? null : originalTitle,
    language: title.original_language,
    countries: title.origin_country ?? [],
    status: title.status || null,
    studios: title.production_companies.map(toCompany),
    keywords: keywords.slice(0, KEYWORDS_SHOWN),
    links: linksOf('title', title.homepage, title.external_ids),
  }
}
const KEYWORDS_SHOWN = 16

export const provider = z.object({
  provider_id: z.number(),
  provider_name: z.string(),
  logo_path: image,
  display_priority: z.number(),
})
export interface Service {
  id: number
  name: string
  logo: string | null
}
export const toService = (entry: z.output<typeof provider>): Service => ({
  id: entry.provider_id,
  name: entry.provider_name,
  logo: entry.logo_path,
})

export const watchProviders = z.object({
  results: z.record(
    z.string(),
    z.object({
      link: z.string(),
      flatrate: z.array(provider).optional(),
      free: z.array(provider).optional(),
      ads: z.array(provider).optional(),
      rent: z.array(provider).optional(),
      buy: z.array(provider).optional(),
    }),
  ),
})

export function availabilityIn(
  region: string,
  { results }: z.output<typeof watchProviders>,
) {
  const country = results[region]
  if (!country) return null

  const list = (...groups: (z.output<typeof provider>[] | undefined)[]) =>
    [
      ...new Map(
        groups
          .flatMap((group) => group ?? [])
          .map((entry) => [entry.provider_id, entry]),
      ).values(),
    ]
      .sort((a, b) => a.display_priority - b.display_priority)
      .map(toService)

  return {
    link: country.link,
    stream: list(country.flatrate, country.free, country.ads),
    rent: list(country.rent),
    buy: list(country.buy),
  }
}

export interface Credit {
  id: number
  name: string
  role: string | null
  photo: string | null
}

/** One entry per person with all their jobs, in the order given. */
export function mergeJobs(
  crew: { id: number; name: string; job: string; photo: string | null }[],
): Credit[] {
  const people = new Map<number, Credit & { jobs: Set<string> }>()
  for (const { id, name, job, photo } of crew) {
    const person = people.get(id)
    if (person) person.jobs.add(job)
    else {
      people.set(id, { id, name, photo, role: null, jobs: new Set([job]) })
    }
  }
  return [...people.values()].map(({ jobs, ...person }) => ({
    ...person,
    role: [...jobs].join(', '),
  }))
}
