import { createFileRoute } from '@tanstack/react-router'

import tmdbLogo from '@/assets/tmdb.svg'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'

export const Route = createFileRoute('/credits')({
  head: () => ({ meta: [{ title: 'Credits | Movie Night' }] }),
  component: CreditsPage,
})

const link = 'underline underline-offset-4'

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
          Credits
        </h1>
        <div className="grid gap-x-12 gap-y-10 text-lg md:grid-cols-3">
          <section className="grid content-start gap-4">
            <img src={tmdbLogo} alt="" width={185} height={24} />
            <h2 className="text-3xl">Film data and images</h2>
            <p>
              Titles, descriptions, people, posters and photographs come from{' '}
              <a className={link} href="https://www.themoviedb.org">
                The Movie Database (TMDB)
              </a>
              .
            </p>
          </section>
          <section className="grid content-start gap-4">
            <h2 className="text-3xl">Where to watch</h2>
            <p>
              Streaming, rental and purchase options are provided by{' '}
              <a className={link} href="https://www.justwatch.com">
                JustWatch
              </a>{' '}
              through TMDB. They differ by country and change often.
            </p>
          </section>
          <section className="grid content-start gap-4">
            <h2 className="text-3xl">The app</h2>
            <p>
              Movie Night is a non-commercial project by{' '}
              <a className={link} href="https://akoskappel.dev">
                Ákos Kappel
              </a>
              . The typeface is Familjen Grotesk.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
