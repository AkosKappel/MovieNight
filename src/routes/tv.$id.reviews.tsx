import { createFileRoute } from '@tanstack/react-router'

import { ReviewsPage } from '@/components/reviews-page'
import { subpageHead } from '@/lib/head'
import { m } from '@/paraglide/messages.js'
import { getReviews } from '@/server/titles.functions'

export const Route = createFileRoute('/tv/$id/reviews')({
  loader: ({ params: { id } }) => getReviews({ data: { kind: 'tv', id } }),
  head: ({ loaderData }) => subpageHead(loaderData, m.reviews(), 'reviews'),
  component: () => <ReviewsPage title={Route.useLoaderData()} />,
})
