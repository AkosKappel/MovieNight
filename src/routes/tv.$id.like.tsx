import { createFileRoute } from '@tanstack/react-router'

import { LikePage } from '@/components/like-page'
import { subpageHead } from '@/lib/head'
import { likeSearch } from '@/lib/like'
import { m } from '@/paraglide/messages.js'
import { getLike } from '@/server/titles.functions'

export const Route = createFileRoute('/tv/$id/like')({
  validateSearch: likeSearch,
  loaderDeps: ({ search }) => ({ changes: search.but ?? [] }),
  loader: ({ params: { id }, deps: { changes } }) =>
    getLike({ data: { kind: 'tv', id, changes } }),
  head: ({ loaderData }) =>
    subpageHead(loaderData?.title, m.like_open(), 'like'),
  component: () => (
    <LikePage
      answer={Route.useLoaderData()}
      wishes={Route.useSearch().but ?? []}
    />
  ),
})
