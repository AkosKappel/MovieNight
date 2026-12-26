import { createFileRoute } from '@tanstack/react-router'

import { BrowsePage } from '@/components/browse-page'
import { tvFilters } from '@/lib/browse'
import { browseHead } from '@/lib/browse-head'
import { getTitles } from '@/server/titles.functions'

export const Route = createFileRoute('/tv/')({
  validateSearch: tvFilters,
  loaderDeps: ({ search }) => search,
  loader: ({ deps: filters }) => getTitles({ data: { kind: 'tv', filters } }),
  head: ({ match, loaderData }) =>
    browseHead('tv', match.search, loaderData?.subject),
  // A page in its place would take the filters away while one is chosen.
  pendingMs: Number.POSITIVE_INFINITY,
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
