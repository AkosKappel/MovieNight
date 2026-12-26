import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'

import { LoadMore, useLoadMore } from '@/components/load-more'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { PersonLink } from '@/components/title-sections'
import { MAX_PAGES } from '@/lib/browse'
import { pageHead } from '@/lib/head'
import { m } from '@/paraglide/messages.js'
import { getPeople } from '@/server/titles.functions'

export const Route = createFileRoute('/people')({
  validateSearch: z.object({
    pages: z.number().int().min(2).max(MAX_PAGES).optional().catch(undefined),
  }),
  loaderDeps: ({ search }) => search,
  loader: ({ deps: { pages = 1 } }) => getPeople({ data: pages }),
  head: () =>
    pageHead(m.people_popular(), { path: '/people', text: m.people_intro() }),
  component: PeoplePage,
})

function PeoplePage() {
  const { people, hasMore } = Route.useLoaderData()
  const { pages = 1 } = Route.useLoaderDeps()
  const navigate = useNavigate({ from: Route.fullPath })
  const { list, remember } = useLoadMore(people.length)
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main id="main" tabIndex={-1} className="flex-1 pb-12 outline-none">
        <h1 className="gutter pt-4 pb-5 text-[clamp(2.75rem,8vw,7.5rem)] leading-[0.9] tracking-[-0.055em]">
          {m.people_popular()}
        </h1>
        <p className="gutter pb-8 text-lg">{m.people_intro()}</p>
        <ul
          ref={list}
          className="grid grid-cols-2 gap-x-3 gap-y-8 gutter leading-tight sm:grid-cols-4 lg:grid-cols-6"
        >
          {people.map((person) => (
            <li key={person.id}>
              <PersonLink person={person} />
            </li>
          ))}
        </ul>
        {hasMore && (
          <LoadMore
            onClick={() => {
              remember()
              navigate({
                search: { pages: pages + 1 },
                replace: true,
                resetScroll: false,
              })
            }}
          />
        )}
      </main>
      <SiteFooter />
    </div>
  )
}
