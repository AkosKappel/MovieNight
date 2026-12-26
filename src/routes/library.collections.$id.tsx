import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { ArrowDown, ArrowUp, FolderX, X } from 'lucide-react'
import { field } from '@/components/field'
import { FilmColours } from '@/components/film-colours'
import {
  Empty,
  LibraryPage,
  mainButton,
  plainButton,
  titlesOf,
} from '@/components/library-page'
import { Poster } from '@/components/poster'
import { TitleLink } from '@/components/title-link'
import { formatRuntime } from '@/lib/format'
import { pageHead } from '@/lib/head'
import { edit, useLibrary } from '@/library/library'
import type { Collection, Library } from '@/library/types'
import { m } from '@/paraglide/messages.js'

export const Route = createFileRoute('/library/collections/$id')({
  head: () => pageHead(m.collections()),
  component: CollectionPage,
})

function CollectionPage() {
  const { id } = Route.useParams()
  const collection = useLibrary()?.collections.find((one) => one.id === id)
  return (
    <LibraryPage heading={collection?.name ?? m.collections()}>
      {(library) =>
        collection ? (
          <Contents key={id} collection={collection} library={library} />
        ) : (
          <Empty
            Icon={FolderX}
            action={
              <Link to="/library/collections" className={mainButton}>
                {m.collections()}
              </Link>
            }
          >
            {m.collection_gone()}
          </Empty>
        )
      }
    </LibraryPage>
  )
}

function Contents({
  collection,
  library,
}: {
  collection: Collection
  library: Library
}) {
  const navigate = useNavigate()
  const titles = titlesOf(library, collection.titles)
  const button =
    'relative z-1 grid size-11 place-items-center rounded-xl hover:inset-ring-2 hover:inset-ring-current disabled:opacity-30'
  return (
    <div className="grid grid-cols-1 gap-8 gutter">
      <div className="flex flex-wrap gap-2">
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            const name = String(
              new FormData(event.currentTarget).get('name'),
            ).trim()
            if (!name || name === collection.name) return
            edit(m.collection_renamed(), (db) =>
              db.renameCollection(collection.id, name),
            )
          }}
        >
          <input
            key={collection.name}
            name="name"
            required
            maxLength={80}
            aria-label={m.collection_name()}
            defaultValue={collection.name}
            className={field}
          />
          <button type="submit" className={plainButton}>
            {m.collection_rename()}
          </button>
        </form>
        <button
          type="button"
          className={plainButton}
          onClick={async () => {
            await navigate({ to: '/library/collections' })
            edit(m.collection_deleted({ name: collection.name }), (db) =>
              db.removeCollection(collection.id),
            )
          }}
        >
          {m.collection_delete()}
        </button>
      </div>
      {titles.length === 0 && <p className="text-xl">{m.collection_empty()}</p>}
      <ol className="grid max-w-5xl grid-cols-1 gap-2.5">
        {titles.map((title, i) => (
          <li key={title.key}>
            <FilmColours
              poster={title.poster}
              className="relative flex items-center gap-4 rounded-3xl p-2"
            >
              <Poster
                poster={title.poster}
                sizes="5rem"
                className="aspect-square w-20 shrink-0 rounded-2xl"
              />
              <div className="min-w-0 flex-1">
                <h2 className="text-[clamp(1.15rem,1.8vw,1.6rem)] leading-[1.05] tracking-tight [overflow-wrap:anywhere]">
                  <TitleLink
                    title={title}
                    className="outline-none after:absolute after:inset-0 after:rounded-3xl focus-visible:after:outline-3 focus-visible:after:outline-offset-3 focus-visible:after:outline-ground-ink"
                  >
                    {title.title}
                  </TitleLink>
                </h2>
                <p>
                  {[title.year, title.runtime && formatRuntime(title.runtime)]
                    .filter(Boolean)
                    .join(', ')}
                </p>
              </div>
              <div className="flex shrink-0">
                <button
                  type="button"
                  disabled={i === 0}
                  aria-label={m.move_up({ title: title.title })}
                  className={button}
                  onClick={() =>
                    edit(null, (db) =>
                      db.moveInCollection(collection.id, title.key, -1),
                    )
                  }
                >
                  <ArrowUp />
                </button>
                <button
                  type="button"
                  disabled={i === titles.length - 1}
                  aria-label={m.move_down({ title: title.title })}
                  className={button}
                  onClick={() =>
                    edit(null, (db) =>
                      db.moveInCollection(collection.id, title.key, 1),
                    )
                  }
                >
                  <ArrowDown />
                </button>
                <button
                  type="button"
                  aria-label={m.collection_take_out({ title: title.title })}
                  className={button}
                  onClick={() =>
                    edit(m.collection_taken_out({ title: title.title }), (db) =>
                      db.setInCollection(collection.id, title, false),
                    )
                  }
                >
                  <X />
                </button>
              </div>
            </FilmColours>
          </li>
        ))}
      </ol>
    </div>
  )
}
