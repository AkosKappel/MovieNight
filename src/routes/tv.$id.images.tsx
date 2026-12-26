import { createFileRoute } from '@tanstack/react-router'

import { MediaPage } from '@/components/media-page'
import { pageHead, withYear } from '@/lib/head'
import { getMedia } from '@/server/titles.functions'

export const Route = createFileRoute('/tv/$id/images')({
  loader: ({ params: { id } }) => getMedia({ data: { kind: 'tv', id } }),
  head: ({ loaderData }) =>
    loaderData ? pageHead(`Images and videos of ${withYear(loaderData)}`) : {},
  component: () => <MediaPage title={Route.useLoaderData()} />,
})
