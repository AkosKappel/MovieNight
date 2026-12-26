import { createFileRoute } from '@tanstack/react-router'

import { BrowsePage } from '@/components/browse-page'
import { filmFilters, headingFor } from '@/lib/browse'
import { pageHead } from '@/lib/head'
import { getTitles } from '@/server/titles.functions'

export const Route = createFileRoute('/films')({
  validateSearch: filmFilters,
  loaderDeps: ({ search }) => search,
  loader: ({ deps: filters }) => getTitles({ data: { kind: 'film', filters } }),
  head: ({ match }) => pageHead(headingFor('film', match.search)),
  component: FilmsPage,
})

function FilmsPage() {
  return (
    <BrowsePage
      kind="film"
      filters={Route.useLoaderDeps()}
      result={Route.useLoaderData()}
    />
  )
}
