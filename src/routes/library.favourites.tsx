import { createFileRoute, Link } from '@tanstack/react-router'
import { Heart } from 'lucide-react'

import {
  Empty,
  LibraryPage,
  mainButton,
  titlesOf,
} from '@/components/library-page'
import { Scroller } from '@/components/scroller'
import { cardSizes, TitleCard } from '@/components/title-link'
import { PersonLink, sectionHeading } from '@/components/title-sections'
import { VirtualGrid } from '@/components/virtual-grid'
import { pageHead } from '@/lib/head'
import type { Library } from '@/library/types'
import { m } from '@/paraglide/messages.js'

export const Route = createFileRoute('/library/favourites')({
  head: () => pageHead(m.favourites()),
  component: FavouritesPage,
})

function FavouritesPage() {
  return (
    <LibraryPage heading={m.favourites()}>
      {(library) => <Favourites library={library} />}
    </LibraryPage>
  )
}

function Favourites({ library }: { library: Library }) {
  const titles = titlesOf(
    library,
    [...library.entries.values()]
      .filter(({ favouriteAt }) => favouriteAt)
      .sort((a, b) => (b.favouriteAt ?? '').localeCompare(a.favouriteAt ?? ''))
      .map(({ key }) => key),
  )
  // The name of someone from an opened copy takes a moment.
  const people = library.people.filter(({ name }) => name)
  if (titles.length === 0 && people.length === 0) {
    return (
      <Empty
        Icon={Heart}
        action={
          <Link to="/films" className={mainButton}>
            {m.watchlist_browse()}
          </Link>
        }
      >
        {m.favourites_empty()}
      </Empty>
    )
  }
  return (
    <div className="grid grid-cols-1 gap-12">
      {people.length > 0 && (
        <section aria-labelledby="people" className="grid gap-5">
          <h2 id="people" className={`gutter ${sectionHeading}`}>
            {m.followed_title()}
          </h2>
          <Scroller label={m.followed_title()}>
            {people.map(({ id, name, photo }) => (
              <li
                key={id}
                className="w-[clamp(8.25rem,13vw,11.5rem)] snap-start leading-tight"
              >
                <PersonLink person={{ id, name, photo, role: null }} />
              </li>
            ))}
          </Scroller>
        </section>
      )}
      {titles.length > 0 && (
        <section aria-labelledby="titles" className="grid gap-5 gutter">
          <h2 id="titles" className={sectionHeading}>
            {m.search_titles()}
          </h2>
          <VirtualGrid items={titles} keyOf={({ key }) => key}>
            {(title) => <TitleCard title={title} sizes={cardSizes} />}
          </VirtualGrid>
        </section>
      )}
    </div>
  )
}
