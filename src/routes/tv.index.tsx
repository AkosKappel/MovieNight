import { createFileRoute } from '@tanstack/react-router'

import { BrowsePage } from '@/components/browse-page'
import { headingFor, tvFilters } from '@/lib/browse'
import { pageHead } from '@/lib/head'
import { getTitles } from '@/server/titles.functions'

export const Route = createFileRoute('/tv/')({
  validateSearch: tvFilters,
  loaderDeps: ({ search }) => search,
  loader: ({ deps: filters }) => getTitles({ data: { kind: 'tv', filters } }),
  head: ({ match }) => pageHead(headingFor('tv', match.search)),
  component: ShowsPage,
})

function ShowsPage() {
  return (
    <BrowsePage
      kind="tv"
      filters={Route.useLoaderDeps()}
      result={Route.useLoaderData()}
    />
  )
}
