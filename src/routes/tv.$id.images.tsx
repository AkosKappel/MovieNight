import { createFileRoute } from '@tanstack/react-router'

import { MediaPage } from '@/components/media-page'
import { subpageHead } from '@/lib/head'
import { m } from '@/paraglide/messages.js'
import { getMedia } from '@/server/titles.functions'

export const Route = createFileRoute('/tv/$id/images')({
  loader: ({ params: { id } }) => getMedia({ data: { kind: 'tv', id } }),
  head: ({ loaderData }) => subpageHead(loaderData, m.media_title(), 'images'),
  component: () => <MediaPage title={Route.useLoaderData()} />,
})
