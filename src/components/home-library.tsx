import { Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'

import { useLibrary } from '@/library/library'
import { keyOf, type Library, type StoredTitle } from '@/library/types'
import { m } from '@/paraglide/messages.js'
import { getSimilar } from '@/server/titles.functions'
import type { ListedTitle } from '@/server/tmdb/shared'
import { HomeSection } from './home-section'
import { titlesOf } from './library-page'
import { Scroller } from './scroller'
import { StripCard } from './title-link'
import { textLink } from './title-sections'
import { ContinueCard, showsToContinue } from './your-title'

const SHOWN = 12
const LIKED = 8

/** What the library adds to the home page. Nothing for someone who keeps none. */
export function HomeLibrary() {
  const library = useLibrary()
  if (!library) return null
  const running = showsToContinue(library)
  const saved = titlesOf(
    library,
    [...library.entries.values()]
      .filter(({ watchlistedAt }) => watchlistedAt)
      .sort((a, b) =>
        (b.watchlistedAt ?? '').localeCompare(a.watchlistedAt ?? ''),
      )
      .slice(0, SHOWN)
      .map(({ key }) => key),
  )
  const liked = lastLiked(library)
  return (
    <>
      <HomeSection heading={m.library_continue()} titles={running}>
        <Scroller label={m.library_continue()}>
          {running.map((show) => (
            <ContinueCard key={show.title.key} show={show} />
          ))}
        </Scroller>
      </HomeSection>
      <HomeSection
        heading={m.watchlist()}
        titles={saved}
        more={
          <Link to="/library" className={textLink}>
            {m.home_watchlist_all()}
          </Link>
        }
      >
        <Scroller label={m.watchlist()}>
          {saved.map((title) => (
            <StripCard key={title.key} title={title} />
          ))}
        </Scroller>
      </HomeSection>
      {liked && <Similar key={liked.key} to={liked} library={library} />}
    </>
  )
}

/** The latest title seen that the user rated highly. */
function lastLiked(library: Library) {
  const liked = titlesOf(
    library,
    [...library.entries.values()].flatMap(({ key, rating = 0 }) =>
      rating >= LIKED ? key : [],
    ),
  )
  const seenOn = ({ key }: StoredTitle) =>
    library.viewings.get(key)?.[0]?.date ?? ''
  return liked.toSorted((a, b) => seenOn(b).localeCompare(seenOn(a)))[0]
}

function Similar({ to, library }: { to: StoredTitle; library: Library }) {
  const [titles, setTitles] = useState<ListedTitle[]>([])
  const { kind, id } = to
  useEffect(() => {
    let current = true
    getSimilar({ data: { kind, id } }).then(
      (answer) => current && setTitles(answer),
      // The page is complete without it.
      () => {},
    )
    return () => {
      current = false
    }
  }, [kind, id])
  const unseen = titles.filter((title) => !library.viewings.has(keyOf(title)))
  const heading = m.home_because({ title: to.title })
  return (
    <HomeSection heading={heading} titles={unseen}>
      <Scroller label={heading}>
        {unseen.map((title) => (
          <StripCard key={title.id} title={title} />
        ))}
      </Scroller>
    </HomeSection>
  )
}
