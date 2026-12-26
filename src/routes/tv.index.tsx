import { createFileRoute } from '@tanstack/react-router'

import { BrowsePage, browseHead } from '@/components/browse-page'
import { tvFilters } from '@/lib/browse'
import { getTitles } from '@/server/titles.functions'

export const Route = createFileRoute('/tv/')({
  validateSearch: tvFilters,
  loaderDeps: ({ search }) => search,
  loader: ({ deps: filters }) => getTitles({ data: { kind: 'tv', filters } }),
  head: ({ match, loaderData }) =>
    browseHead('tv', match.search, loaderData?.subject),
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
