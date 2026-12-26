import { createFileRoute } from '@tanstack/react-router'

import { BrowsePage, browseHead } from '@/components/browse-page'
import { filmFilters } from '@/lib/browse'
import { getTitles } from '@/server/titles.functions'

export const Route = createFileRoute('/films')({
  validateSearch: filmFilters,
  loaderDeps: ({ search }) => search,
  loader: ({ deps: filters }) => getTitles({ data: { kind: 'film', filters } }),
  head: ({ match, loaderData }) =>
    browseHead('film', match.search, loaderData?.subject),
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
