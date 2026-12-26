import { createFileRoute } from '@tanstack/react-router'

import { BrowsePage } from '@/components/browse-page'
import { filmFilters } from '@/lib/browse'
import { browseHead } from '@/lib/browse-head'
import { getTitles } from '@/server/titles.functions'

export const Route = createFileRoute('/films')({
  validateSearch: filmFilters,
  loaderDeps: ({ search }) => search,
  loader: ({ deps: filters }) => getTitles({ data: { kind: 'film', filters } }),
  head: ({ match, loaderData }) =>
    browseHead('film', match.search, loaderData?.subject),
  // A page in its place would take the filters away while one is chosen.
  pendingMs: Number.POSITIVE_INFINITY,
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
