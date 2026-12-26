import type { AnyTitle } from '@/components/title-page'
import { pageHead, titlePath, withYear } from './head'
import { imageUrl } from './image'

export function titleHead(title: AnyTitle) {
  const isFilm = title.kind === 'film'
  const people = title.crew.map(({ name }) => ({ '@type': 'Person', name }))
  return pageHead(withYear(title), {
    path: titlePath(title),
    text: title.overview,
    image: title.backdrop,
    data: {
      '@type': isFilm ? 'Movie' : 'TVSeries',
      name: title.title,
      alternateName: title.details.originalTitle ?? undefined,
      description: title.overview ?? undefined,
      image: title.poster ? imageUrl(title.poster, 'w780') : undefined,
      genre: title.genres.map(({ name }) => name),
      contentRating: title.certification ?? undefined,
      ...(isFilm
        ? {
            datePublished: title.released ?? undefined,
            duration: title.runtime ? `PT${title.runtime}M` : undefined,
            director: people,
          }
        : { numberOfEpisodes: title.episodes ?? undefined, creator: people }),
      actor: title.cast
        .slice(0, 8)
        .map(({ name }) => ({ '@type': 'Person', name })),
    },
  })
}
