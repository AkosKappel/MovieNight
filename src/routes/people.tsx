import { createFileRoute } from '@tanstack/react-router'

import { EndlessGrid } from '@/components/endless-grid'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { pageTitle } from '@/components/tabs'
import { PersonLink } from '@/components/title-sections'
import { pageHead } from '@/lib/head'
import { m } from '@/paraglide/messages.js'
import { getPeople } from '@/server/titles.functions'

const toPage = ({
  people,
  hasMore,
}: Awaited<ReturnType<typeof getPeople>>) => ({
  items: people,
  hasMore,
})

export const Route = createFileRoute('/people')({
  loader: () => getPeople({ data: 1 }),
  head: () =>
    pageHead(m.people_popular(), { path: '/people', text: m.people_intro() }),
  component: PeoplePage,
})

function PeoplePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex-1 pb-16 outline-none">
        <h1 className={`gutter pt-4 pb-5 ${pageTitle}`}>
          {m.people_popular()}
        </h1>
        <p className="gutter pb-8 text-lg">{m.people_intro()}</p>
        <div className="gutter">
          <EndlessGrid
            id="people"
            first={toPage(Route.useLoaderData())}
            load={async (page) => toPage(await getPeople({ data: page }))}
            keyOf={({ id }) => id}
            layout="people"
          >
            {(person) => <PersonLink person={person} />}
          </EndlessGrid>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
