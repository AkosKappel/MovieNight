import { createFileRoute } from '@tanstack/react-router'

import { CreditsPage } from '@/components/credits-page'
import { pageHead, withYear } from '@/lib/head'
import { getCredits } from '@/server/titles.functions'

export const Route = createFileRoute('/film/$id/credits')({
  loader: ({ params: { id } }) => getCredits({ data: { kind: 'film', id } }),
  head: ({ loaderData }) =>
    loaderData ? pageHead(`Cast and crew of ${withYear(loaderData)}`) : {},
  component: () => <CreditsPage title={Route.useLoaderData()} />,
})
