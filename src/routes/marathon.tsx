import { createFileRoute } from '@tanstack/react-router'

import { Finder } from '@/components/finder'
import { SeriesCard } from '@/components/series-card'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { cardGrid } from '@/components/title-link'
import { sectionHeading } from '@/components/title-sections'
import { pageHead } from '@/lib/head'
import { m } from '@/paraglide/messages.js'
import { getMarathonIdeas } from '@/server/titles.functions'

export const Route = createFileRoute('/marathon')({
  loader: () => getMarathonIdeas(),
  head: () =>
    pageHead(m.marathon_title(), {
      path: '/marathon',
      text: m.marathon_tile(),
    }),
  component: MarathonIdeasPage,
})

function MarathonIdeasPage() {
  const ideas = Route.useLoaderData()
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main
        id="main"
        tabIndex={-1}
        className="grid flex-1 grid-cols-1 content-start gap-10 gutter pt-4 pb-16 outline-none"
      >
        <div className="grid gap-5">
          <h1 className="text-[clamp(2.75rem,8vw,7.5rem)] leading-[0.9] tracking-[-0.055em]">
            {m.marathon_title()}
          </h1>
          <p className="max-w-[44ch] text-[clamp(1.125rem,1.8vw,1.5rem)] leading-snug text-pretty">
            {m.marathon_tile()}
          </p>
          <div className="grid gap-5">
            <Finder label={m.marathon_search()} type="series">
              {({ series }) =>
                series.length > 0 ? (
                  <ul aria-label={m.search_series()} className={cardGrid}>
                    {series.map((one) => (
                      <li key={one.id}>
                        <SeriesCard series={one} marathon />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p role="status">{m.compare_nothing()}</p>
                )
              }
            </Finder>
          </div>
        </div>
        {ideas.length > 0 && (
          <section aria-labelledby="ideas" className="grid gap-6">
            <h2 id="ideas" className={sectionHeading}>
              {m.marathon_popular()}
            </h2>
            <ul className={cardGrid}>
              {ideas.map((series) => (
                <li key={series.id} className="reveal">
                  <SeriesCard
                    series={series}
                    marathon
                    note={m.count_films({ count: series.count })}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  )
}
