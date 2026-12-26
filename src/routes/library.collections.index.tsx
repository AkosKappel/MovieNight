import { createFileRoute, Link } from '@tanstack/react-router'
import { FilmColours } from '@/components/film-colours'
import { LibraryPage, titlesOf } from '@/components/library-page'
import { Poster } from '@/components/poster'
import { NewCollection } from '@/components/your-title'
import { pageHead } from '@/lib/head'
import { m } from '@/paraglide/messages.js'

const POSTERS_SHOWN = 3

export const Route = createFileRoute('/library/collections/')({
  head: () => pageHead(m.collections()),
  component: CollectionsPage,
})

function CollectionsPage() {
  return (
    <LibraryPage heading={m.collections()}>
      {(library) => (
        <div className="grid grid-cols-1 gap-8 gutter">
          <div className="max-w-xl">
            <p className="text-lg text-pretty">{m.collections_intro()}</p>
            <NewCollection />
          </div>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {library.collections.map(({ id, name, titles }) => {
              const posters = titlesOf(library, titles).slice(0, POSTERS_SHOWN)
              return (
                <li key={id}>
                  <FilmColours
                    poster={posters[0]?.poster ?? null}
                    className="group relative grid h-full content-between gap-4 rounded-panel p-3 duration-200 ease-settle hover:-translate-y-1 motion-safe:transition-transform"
                  >
                    <div className="grid grid-cols-3 gap-1.5">
                      {Array.from({ length: POSTERS_SHOWN }, (_, i) =>
                        posters[i] ? (
                          <Poster
                            key={posters[i].key}
                            poster={posters[i].poster}
                            sizes="11rem"
                            className="aspect-2/3 w-full rounded-2xl"
                          />
                        ) : (
                          <div
                            // biome-ignore lint/suspicious/noArrayIndexKey: empty places have no other name
                            key={i}
                            className="aspect-2/3 rounded-2xl bg-film-deep/25"
                          />
                        ),
                      )}
                    </div>
                    <div className="px-2 pb-2">
                      <h2 className="text-2xl [overflow-wrap:anywhere]">
                        <Link
                          to="/library/collections/$id"
                          params={{ id }}
                          className="outline-none after:absolute after:inset-0 after:rounded-panel focus-visible:after:outline-3 focus-visible:after:outline-offset-3 focus-visible:after:outline-ground-ink"
                        >
                          {name}
                        </Link>
                      </h2>
                      <p className="mt-1">
                        {m.count_titles({ count: titles.length })}
                      </p>
                    </div>
                  </FilmColours>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </LibraryPage>
  )
}
