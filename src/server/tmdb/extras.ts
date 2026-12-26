import { z } from 'zod'

import type { Kind } from '@/lib/browse'
import { requestTmdb, type Session } from './client'
import { filmCredits, toCastCredit } from './film'
import {
  type Credit,
  DAY,
  departmentName,
  image,
  jobName,
  mergeJobs,
  videoLanguages,
  videos,
  yearOf,
} from './shared'
import { showCredits, toShowCredit } from './show'

const pathOf = (kind: Kind, id: number) =>
  `/${kind === 'film' ? 'movie' : 'tv'}/${id}`

/** What the pages below a title show of the title itself. */
const summary = z.object({
  id: z.number(),
  title: z.string().optional(),
  name: z.string().optional(),
  release_date: z.string().nullish(),
  first_air_date: z.string().nullish(),
  poster_path: image,
})

function toSummary(kind: Kind, title: z.output<typeof summary>) {
  return {
    kind,
    id: title.id,
    title: title.title ?? title.name ?? 'Untitled',
    year: yearOf(title.release_date || title.first_air_date),
    poster: title.poster_path,
  }
}

export type Credits = Awaited<ReturnType<typeof fetchCredits>>

/** The full cast, and the crew by department. */
export async function fetchCredits(kind: Kind, id: number, session: Session) {
  const request = { path: pathOf(kind, id), cacheSeconds: DAY, session }
  if (kind === 'film') {
    const film = await requestTmdb({
      ...request,
      params: { append_to_response: 'credits' },
      schema: summary.extend({ credits: filmCredits }),
    })
    return {
      ...toSummary(kind, film),
      cast: film.credits.cast
        .toSorted((a, b) => a.order - b.order)
        .map(toCastCredit),
      crew: byDepartment(film.credits.crew),
    }
  }
  const show = await requestTmdb({
    ...request,
    params: { append_to_response: 'aggregate_credits' },
    schema: summary.extend({ aggregate_credits: showCredits }),
  })
  return {
    ...toSummary(kind, show),
    cast: show.aggregate_credits.cast
      .toSorted((a, b) => a.order - b.order)
      .map(toShowCredit),
    crew: byDepartment(
      show.aggregate_credits.crew.flatMap(({ jobs, ...person }) =>
        jobs.map(({ job }) => ({ ...person, job })),
      ),
    ),
  }
}

function byDepartment(
  crew: {
    id: number
    name: string
    job: string
    department: string
    profile_path: string | null
  }[],
) {
  const departments = Map.groupBy(crew, (member) => member.department)
  // Those who made the film first, the many names of the large departments last.
  const first = ['Directing', 'Writing', 'Production', 'Camera', 'Editing']
  const rank = (name: string) => (first.indexOf(name) + 1 || 99) - 1
  return [...departments]
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
    .map(([name, members]): { name: string; people: Credit[] } => ({
      name: departmentName(name),
      people: mergeJobs(
        members.map(({ id, name, job, profile_path }) => ({
          id,
          name,
          job: jobName(job),
          photo: profile_path,
        })),
      ),
    }))
}

const picture = z.object({
  file_path: image,
  width: z.number(),
  height: z.number(),
})
const BACKDROPS_SHOWN = 40
const POSTERS_SHOWN = 24

export type Media = Awaited<ReturnType<typeof fetchMedia>>

export async function fetchMedia(kind: Kind, id: number, session: Session) {
  const title = await requestTmdb({
    path: pathOf(kind, id),
    params: {
      append_to_response: 'images,videos',
      include_image_language: `${session.locale},en,null`,
      ...videoLanguages(session),
    },
    schema: summary.extend({
      videos,
      images: z.object({
        backdrops: z.array(picture),
        posters: z.array(picture),
      }),
    }),
    cacheSeconds: DAY,
    session,
  })
  const pictures = (list: z.output<typeof picture>[], count: number) =>
    list
      .slice(0, count)
      .flatMap(({ file_path, width, height }) =>
        file_path ? { image: file_path, width, height } : [],
      )
  return {
    ...toSummary(kind, title),
    backdrops: pictures(title.images.backdrops, BACKDROPS_SHOWN),
    posters: pictures(title.images.posters, POSTERS_SHOWN),
    videos: title.videos.results
      .filter((video) => video.site === 'YouTube')
      .map(({ key, name, type }) => ({ key, name, type })),
  }
}
