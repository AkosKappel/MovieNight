import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useRef, useState } from 'react'

import { imageSet, imageUrl } from '@/lib/image'
import { m } from '@/paraglide/messages.js'
import type { Picture } from '@/server/tmdb/shared'
import { useShowAll } from './show-all'
import { sectionHeading } from './title-sections'

interface PictureGroup {
  heading: string
  alt: (number: number) => string
  pictures: Picture[]
  /** Wide pictures get large tiles, the first one the place of four. */
  wide?: boolean
}

const SHOWN = 12
/** Pixels a finger moves for the next picture. */
const SWIPE = 48

/** Groups of pictures that open large, one viewer for all of them. */
export function Galleries({
  label,
  groups,
}: {
  label: string
  groups: PictureGroup[]
}) {
  const viewer = useRef<HTMLDialogElement>(null)
  const [shown, setShown] = useState(0)
  const from = useRef<number>(null)
  const all = groups.flatMap(({ pictures, alt, wide }) =>
    pictures.map((picture, i) => ({ ...picture, alt: alt(i + 1), wide })),
  )
  const current = all[shown]
  const step = (by: number) => setShown((shown + by + all.length) % all.length)

  return (
    <>
      {groups.map((group, i) => {
        const before = groups
          .slice(0, i)
          .reduce((sum, { pictures }) => sum + pictures.length, 0)
        return (
          <Gallery
            key={group.heading}
            {...group}
            onOpen={(index) => {
              setShown(before + index)
              viewer.current?.showModal()
            }}
          />
        )
      })}
      <dialog
        ref={viewer}
        aria-label={label}
        onKeyDown={(event) => {
          const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
          if (by) step(by)
        }}
        onPointerDown={(event) => {
          from.current = event.pointerType === 'mouse' ? null : event.clientX
        }}
        onPointerUp={(event) => {
          const moved = from.current === null ? 0 : event.clientX - from.current
          if (Math.abs(moved) > SWIPE) step(moved > 0 ? -1 : 1)
        }}
        className="modal m-0 h-dvh max-h-none w-screen max-w-none touch-pan-y overflow-hidden bg-film-deep p-0 text-white"
      >
        {current && (
          <>
            <img
              // A new element, so that the last picture does not linger.
              key={shown}
              src={imageUrl(current.image, current.wide ? 'w1280' : 'w780')}
              alt={current.alt}
              draggable={false}
              className="size-full object-contain px-2 py-20 sm:px-24"
            />
            <p
              aria-live="polite"
              className="absolute top-5 left-5 rounded-full bg-black/45 px-4 py-2 font-bold tabular-nums"
            >
              {m.media_position({ number: shown + 1, total: all.length })}
            </p>
            <button
              type="button"
              aria-label={m.close()}
              onClick={() => viewer.current?.close()}
              className={`top-4 right-4 ${round}`}
            >
              <X />
            </button>
            {all.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label={m.previous()}
                  onClick={() => step(-1)}
                  className={`bottom-4 left-4 sm:top-1/2 sm:bottom-auto sm:-translate-y-1/2 ${round}`}
                >
                  <ChevronLeft className="size-7" />
                </button>
                <button
                  type="button"
                  aria-label={m.next()}
                  onClick={() => step(1)}
                  className={`right-4 bottom-4 sm:top-1/2 sm:bottom-auto sm:-translate-y-1/2 ${round}`}
                >
                  <ChevronRight className="size-7" />
                </button>
              </>
            )}
          </>
        )}
      </dialog>
    </>
  )
}

const round =
  'absolute grid size-14 place-items-center rounded-full bg-film text-film-ink duration-150 hover:scale-108 active:scale-95 motion-safe:transition-transform'

function Gallery({
  heading,
  alt,
  pictures,
  wide,
  onOpen,
}: PictureGroup & { onOpen: (index: number) => void }) {
  const { shown, button } = useShowAll(pictures, SHOWN)
  if (pictures.length === 0) return null
  return (
    <section aria-label={heading} className="grid gap-6 gutter">
      <h2 className={sectionHeading}>{heading}</h2>
      <ul
        className={`grid gap-2.5 ${
          wide
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 sm:[&>:first-child]:col-span-2 sm:[&>:first-child]:row-span-2'
            : 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-6'
        }`}
      >
        {shown.map((picture, i) => (
          <li key={picture.image}>
            <button
              type="button"
              onClick={() => onOpen(i)}
              className="block size-full overflow-hidden rounded-art"
            >
              <img
                src={imageUrl(picture.image, 'w500')}
                srcSet={imageSet(picture.image, ['w300', 'w780'])}
                sizes={
                  wide
                    ? '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw'
                    : '(min-width: 1024px) 17vw, (min-width: 640px) 25vw, 50vw'
                }
                alt={alt(i + 1)}
                loading="lazy"
                width={picture.width}
                height={picture.height}
                className="size-full object-cover duration-500 ease-settle hover:scale-103 motion-safe:transition-transform"
              />
            </button>
          </li>
        ))}
      </ul>
      {button}
    </section>
  )
}
