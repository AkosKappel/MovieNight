import { createFileRoute } from '@tanstack/react-router'
import { FileUp } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { LibraryPage, mainButton, plainButton } from '@/components/library-page'
import { Poster } from '@/components/poster'
import { sectionHeading, textLink } from '@/components/title-sections'
import { saveFile } from '@/lib/files'
import { pageHead } from '@/lib/head'
import type { ImportJob } from '@/library/letterboxd-import'
import { edit, today } from '@/library/library'
import { notify } from '@/library/notices'
import type { Added } from '@/library/transfer'
import type { Library } from '@/library/types'
import { m } from '@/paraglide/messages.js'

export const Route = createFileRoute('/library/data')({
  head: () => pageHead(m.library_data()),
  component: DataPage,
})

function DataPage() {
  return (
    <LibraryPage heading={m.library_data()}>
      {(library) => (
        <div className="grid grid-cols-1 gap-14 gutter">
          <Letterboxd />
          <Backup library={library} />
        </div>
      )}
    </LibraryPage>
  )
}

function summary(added: Added) {
  const parts = [
    added.watchlist && m.added_watchlist({ count: added.watchlist }),
    added.viewings && m.count_viewings({ count: added.viewings }),
    added.ratings && m.added_ratings({ count: added.ratings }),
    added.favourites && m.added_favourites({ count: added.favourites }),
    added.followed && m.added_followed({ count: added.followed }),
    added.collections && m.added_collections({ count: added.collections }),
    added.episodes && m.count_episodes({ count: added.episodes }),
  ].filter(Boolean)
  return parts.length > 0
    ? m.import_done({ parts: parts.join(', ') })
    : m.import_nothing_new()
}

function Backup({ library }: { library: Library }) {
  async function download() {
    const { toBackup } = await import('@/library/transfer')
    const file = new Blob([JSON.stringify(toBackup(library), null, 1)], {
      type: 'application/json',
    })
    saveFile(file, `movie-night-${today()}.json`)
  }

  async function read(file: File) {
    const { merge, parseBackup } = await import('@/library/transfer')
    const backup = parseBackup(await file.text())
    if (!backup) notify(m.import_wrong_file())
    else await edit(null, async () => notify(summary(await merge(backup))))
  }

  return (
    <>
      <section className="grid justify-items-start gap-5">
        <h2 className={sectionHeading}>{m.backup_heading()}</h2>
        <p className="max-w-[60ch] text-lg text-pretty">{m.backup_text()}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={mainButton} onClick={download}>
            {m.backup_save()}
          </button>
          <FileButton accept=".json,application/json" onFile={read}>
            {m.backup_open()}
          </FileButton>
        </div>
      </section>
      <section className="grid justify-items-start gap-5">
        <h2 className={sectionHeading}>{m.library_delete()}</h2>
        <p className="max-w-[60ch] text-lg text-pretty">
          {m.library_delete_text()}
        </p>
        <button
          type="button"
          className={plainButton}
          onClick={async () => {
            const [{ toBackup, merge }, { readLibrary }] = await Promise.all([
              import('@/library/transfer'),
              import('@/library/db'),
            ])
            const before = toBackup(await readLibrary())
            edit(m.library_deleted(), async (db) => {
              await db.deleteLibrary()
              return () => merge(before)
            })
          }}
        >
          {m.library_delete()}
        </button>
      </section>
    </>
  )
}

function FileButton({
  accept,
  onFile,
  children,
}: {
  accept: string
  onFile: (file: File) => void
  children: string
}) {
  const [over, setOver] = useState(false)
  const take = (file: File | undefined) => file && onFile(file)
  return (
    <label
      onDragOver={(event) => {
        event.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault()
        setOver(false)
        take(event.dataTransfer.files[0])
      }}
      className={`flex min-h-32 w-full max-w-xl cursor-pointer flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-art border-2 border-dashed border-ground-ink/50 p-6 text-lg font-bold duration-150 hover:border-ground-ink hover:bg-chip has-focus-visible:outline-3 has-focus-visible:outline-offset-3 motion-safe:transition-colors ${over ? 'border-ground-ink bg-chip' : ''}`}
    >
      <input
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(event) => {
          take(event.target.files?.[0])
          // The same file can be chosen again.
          event.target.value = ''
        }}
      />
      <FileUp className="size-7" />
      {children}
      <span className="w-full text-center text-base font-medium pointer-coarse:hidden">
        {m.file_drop()}
      </span>
    </label>
  )
}

function Letterboxd() {
  const [job, setJob] = useState<ImportJob>()
  const [failed, setFailed] = useState(false)
  const active = useRef(true)

  /** Goes on where the last visit stopped. */
  async function run() {
    const { matchNext, readJob } = await import('@/library/letterboxd-import')
    setFailed(false)
    try {
      do {
        setJob(await readJob())
      } while (active.current && (await matchNext()))
      setJob(await readJob())
    } catch {
      setFailed(true)
    }
  }

  // biome-ignore lint/correctness/useExhaustiveDependencies: once, when the page opens
  useEffect(() => {
    active.current = true
    run()
    return () => {
      active.current = false
    }
  }, [])

  async function start(file: File) {
    const { startImport } = await import('@/library/letterboxd-import')
    try {
      await startImport(file)
    } catch {
      return notify(m.import_wrong_file())
    }
    await run()
  }

  const done = job
    ? Object.keys(job.chosen).length +
      Object.keys(job.doubtful).filter((name) => !(name in job.chosen)).length
    : 0
  const open = job
    ? Object.entries(job.doubtful).filter(([name]) => !(name in job.chosen))
    : []
  const matched = job && done >= job.films.length

  return (
    <section className="grid justify-items-start gap-5">
      <h2 className={sectionHeading}>{m.letterboxd_heading()}</h2>
      {!job && (
        <>
          <p className="max-w-[60ch] text-lg text-pretty">
            {m.letterboxd_text()}{' '}
            <a
              href="https://letterboxd.com/settings/data/"
              className="underline underline-offset-4"
            >
              letterboxd.com/settings/data
            </a>
          </p>
          <FileButton accept=".zip,application/zip" onFile={start}>
            {m.letterboxd_choose()}
          </FileButton>
        </>
      )}
      {job && (
        <div className="grid w-full max-w-5xl gap-5">
          <div role="status">
            <p className="mb-3 text-lg">
              {matched
                ? m.letterboxd_matched({
                    found: Object.values(job.chosen).filter(Boolean).length,
                    all: job.films.length,
                  })
                : m.letterboxd_matching({ done, all: job.films.length })}
            </p>
            {!matched && (
              <progress
                value={done}
                max={job.films.length}
                aria-label={m.letterboxd_heading()}
                className="h-3 w-full appearance-none overflow-hidden rounded-full bg-chip [&::-moz-progress-bar]:bg-ground-ink [&::-webkit-progress-bar]:bg-chip [&::-webkit-progress-value]:bg-ground-ink"
              />
            )}
          </div>
          {failed && (
            <p className="flex flex-wrap items-center gap-4 font-bold">
              {m.letterboxd_stopped()}
              <button type="button" className={plainButton} onClick={run}>
                {m.try_again()}
              </button>
            </p>
          )}
          {matched && open.length > 0 && (
            <>
              <p className="max-w-[60ch] text-lg text-pretty">
                {m.letterboxd_doubtful({ count: open.length })}
              </p>
              <ul className="grid gap-2.5">
                {open.map(([name, candidates]) => (
                  <Doubtful
                    key={name}
                    name={name}
                    candidates={candidates}
                    onChosen={run}
                  />
                ))}
              </ul>
            </>
          )}
          <div className="flex flex-wrap gap-2">
            {matched && (
              <button
                type="button"
                className={mainButton}
                onClick={() =>
                  edit(null, async () => {
                    const { finishImport } = await import(
                      '@/library/letterboxd-import'
                    )
                    const added = await finishImport()
                    setJob(undefined)
                    if (added) notify(summary(added))
                  })
                }
              >
                {m.letterboxd_finish()}
              </button>
            )}
            <button
              type="button"
              className={plainButton}
              onClick={async () => {
                const { cancelImport } = await import(
                  '@/library/letterboxd-import'
                )
                await cancelImport()
                setJob(undefined)
              }}
            >
              {m.cancel()}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

function Doubtful({
  name,
  candidates,
  onChosen,
}: {
  name: string
  candidates: ImportJob['doubtful'][string]
  onChosen: () => void
}) {
  const settle = async (title: (typeof candidates)[number] | null) => {
    const { choose } = await import('@/library/letterboxd-import')
    await choose(name, title)
    onChosen()
  }
  return (
    <li className="grid gap-3 rounded-art bg-chip p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-6">
        <h3 className="text-xl">{name}</h3>
        <button type="button" className={textLink} onClick={() => settle(null)}>
          {m.letterboxd_leave_out()}
        </button>
      </div>
      {candidates.length === 0 && <p>{m.letterboxd_unknown()}</p>}
      <ul className="flex flex-wrap gap-2">
        {candidates.map((title) => (
          <li key={title.id}>
            <button
              type="button"
              onClick={() => settle(title)}
              className="flex min-h-14 max-w-72 items-center gap-3 rounded-2xl bg-ground p-1.5 pr-4 text-left leading-tight hover:outline-2"
            >
              <Poster
                poster={title.poster}
                sizes="3rem"
                className="aspect-2/3 w-10 shrink-0 rounded-lg"
              />
              <span>
                <strong className="block">{title.title}</strong>
                {title.year}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </li>
  )
}
