import { createFileRoute } from '@tanstack/react-router'

import { CreditsPage } from '@/components/credits-page'
import { subpageHead } from '@/lib/head'
import { m } from '@/paraglide/messages.js'
import { getCredits } from '@/server/titles.functions'

export const Route = createFileRoute('/tv/$id/credits')({
  loader: ({ params: { id } }) => getCredits({ data: { kind: 'tv', id } }),
  head: ({ loaderData }) =>
    subpageHead(loaderData, m.credits_title(), 'credits'),
  component: () => <CreditsPage title={Route.useLoaderData()} />,
})
