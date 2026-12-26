import { createFileRoute, Link } from '@tanstack/react-router'
import { CloudOff, Compass, Sparkles } from 'lucide-react'

import { GridSkeleton } from '@/components/grid-skeleton'
import { Empty, LibraryPage, mainButton } from '@/components/library-page'
import { cardSizes, TitleCard } from '@/components/title-link'
import { VirtualGrid } from '@/components/virtual-grid'
import { pageHead } from '@/lib/head'
import type { Library } from '@/library/types'
import { useSuggestions } from '@/library/use-suggestions'
import { m } from '@/paraglide/messages.js'

export const Route = createFileRoute('/library/for-you')({
  head: () => pageHead(m.foryou_title()),
  component: ForYouPage,
})

function ForYouPage() {
  return (
    <LibraryPage heading={m.foryou_title()}>
      {(library) => <ForYou library={library} />}
    </LibraryPage>
  )
}

function ForYou({ library }: { library: Library }) {
  const { seeds, suggestions, failed, retry } = useSuggestions(library)
  if (seeds.length === 0) {
    return (
      <Empty
        Icon={Sparkles}
        action={
          <Link to="/films" className={mainButton}>
            {m.watchlist_browse()}
          </Link>
        }
      >
        {m.foryou_empty()}
      </Empty>
    )
  }
  if (failed) {
    return (
      <div role="alert">
        <Empty
          Icon={CloudOff}
          action={
            <button type="button" className={mainButton} onClick={retry}>
              {m.try_again()}
            </button>
          }
        >
          {m.foryou_failed()}
        </Empty>
      </div>
    )
  }
  if (suggestions?.length === 0) {
    return <Empty Icon={Compass}>{m.foryou_none()}</Empty>
  }
  return (
    <div className="grid gap-6 gutter">
      <p className="max-w-[60ch] text-lg text-pretty">{m.foryou_intro()}</p>
      {suggestions ? (
        <VirtualGrid
          items={suggestions}
          keyOf={({ title }) => `${title.kind}-${title.id}`}
        >
          {({ title, because }) => (
            <TitleCard
              title={title}
              sizes={cardSizes}
              note={m.foryou_like({ title: because.title })}
            />
          )}
        </VirtualGrid>
      ) : (
        <GridSkeleton count={10} />
      )}
    </div>
  )
}
