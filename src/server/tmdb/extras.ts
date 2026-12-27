import { z } from 'zod'

import type { Kind } from '@/lib/browse'
import { requestTmdb, type Session } from './client'
import { filmCredits, toCastCredit } from './film'
import {
  appendFor,
  type Credit,
  DAY,
  departmentName,
  image,
  jobName,
  mergeJobs,
  picture,
  pictures,
  textsOf,
  translations,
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
  translations: translations.optional(),
})

function toSummary(kind: Kind, title: z.output<typeof summary>) {
  return {
    kind,
    id: title.id,
    title: textsOf(
      title.title ?? title.name ?? 'Untitled',
      {},
      title.translations,
    ).title,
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
      params: { append_to_response: appendFor(session, 'credits') },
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
    params: { append_to_response: appendFor(session, 'aggregate_credits') },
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

const BACKDROPS_SHOWN = 40
const POSTERS_SHOWN = 24

export type Media = Awaited<ReturnType<typeof fetchMedia>>

export async function fetchMedia(kind: Kind, id: number, session: Session) {
  const title = await requestTmdb({
    path: pathOf(kind, id),
    params: {
      append_to_response: appendFor(session, 'images,videos'),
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
  return {
    ...toSummary(kind, title),
    backdrops: pictures(title.images.backdrops, BACKDROPS_SHOWN),
    posters: pictures(title.images.posters, POSTERS_SHOWN),
    videos: title.videos.results
      .filter((video) => video.site === 'YouTube')
      .map(({ key, name, type }) => ({ key, name, type })),
  }
}

export type Reviews = Awaited<ReturnType<typeof fetchReviews>>

/** Reviews by TMDB's users. Nearly all are in English, so that is what we ask for. */
export async function fetchReviews(kind: Kind, id: number, session: Session) {
  const [title, reviews] = await Promise.all([
    requestTmdb({
      path: pathOf(kind, id),
      params:
        session.locale === 'en' ? {} : { append_to_response: 'translations' },
      schema: summary,
      cacheSeconds: DAY,
      session,
    }),
    requestTmdb({
      path: `${pathOf(kind, id)}/reviews`,
      schema: z.object({
        results: z.array(
          z.object({
            id: z.string(),
            author: z.string(),
            content: z.string(),
            created_at: z.string(),
            url: z.string(),
            author_details: z.object({ rating: z.number().nullish() }),
          }),
        ),
      }),
      cacheSeconds: DAY,
      session: { ...session, locale: 'en' },
    }),
  ])
  return {
    ...toSummary(kind, title),
    reviews: reviews.results.map((review) => ({
      id: review.id,
      author: review.author,
      text: review.content,
      date: review.created_at.slice(0, 10),
      url: review.url,
      rating: review.author_details.rating || null,
    })),
  }
}
