import { createFileRoute, Link } from '@tanstack/react-router'

import {
  Fact,
  factLink,
  TitlePage,
  TitlePending,
} from '@/components/title-page'
import { pageHead, withYear } from '@/lib/head'
import { m } from '@/paraglide/messages.js'
import { getFilm } from '@/server/titles.functions'

export const Route = createFileRoute('/film/$id/')({
  loader: ({ params: { id } }) => getFilm({ data: id }),
  head: ({ loaderData }) =>
    loaderData
      ? pageHead(withYear(loaderData.title), {
          text: loaderData.title.overview,
          image: loaderData.title.backdrop,
        })
      : {},
  component: FilmPage,
  pendingComponent: TitlePending,
})

function FilmPage() {
  const { title: film, region, services } = Route.useLoaderData()
  return (
    // A new film starts with closed dialogs.
    <TitlePage
      key={film.id}
      title={film}
      region={region}
      services={services}
      facts={
        <>
          {film.year && <Fact label={m.fact_year()}>{film.year}</Fact>}
          {film.collection && (
            <Fact label={m.fact_part_of()}>
              <Link
                to="/collection/$id"
                params={{ id: film.collection.id }}
                className={factLink}
              >
                {film.collection.name}
              </Link>
            </Fact>
          )}
        </>
      }
    />
  )
}
