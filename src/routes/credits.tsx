import { createFileRoute } from '@tanstack/react-router'

import tmdbLogo from '@/assets/tmdb.svg'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { pageHead } from '@/lib/head'
import { m } from '@/paraglide/messages.js'

export const Route = createFileRoute('/credits')({
  head: () => pageHead(m.about_title(), { path: '/credits' }),
  component: CreditsPage,
})

const link =
  'inline-flex min-h-11 items-center justify-self-start underline underline-offset-4'

function CreditsPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main
        id="main"
        tabIndex={-1}
        className="grid flex-1 content-start gap-12 gutter pt-8 pb-16 outline-none"
      >
        <h1 className="text-[clamp(3rem,9vw,8rem)] leading-[0.88] tracking-[-0.055em]">
          {m.about_title()}
        </h1>
        <div className="grid gap-x-12 gap-y-10 text-lg md:grid-cols-3">
          <section className="grid content-start gap-4">
            <img src={tmdbLogo} alt="" width={185} height={24} />
            <h2 className="text-3xl">{m.about_data()}</h2>
            <p>{m.about_data_text()}</p>
            <a className={link} href="https://www.themoviedb.org">
              themoviedb.org
            </a>
          </section>
          <section className="grid content-start gap-4">
            <h2 className="text-3xl">{m.where_heading()}</h2>
            <p>{m.about_where_text()}</p>
            <a className={link} href="https://www.justwatch.com">
              justwatch.com
            </a>
          </section>
          <section className="grid content-start gap-4">
            <h2 className="text-3xl">{m.about_app()}</h2>
            <p>{m.about_app_text()}</p>
            <a className={link} href="https://akoskappel.dev">
              akoskappel.dev
            </a>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
