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
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-film-deep p-0 text-white"
      >
        {current && (
          <div className="grid h-full grid-rows-[1fr_auto]">
            <img
              // A new element, so that the last picture does not linger.
              key={shown}
              src={imageUrl(current.image, current.wide ? 'w1280' : 'w780')}
              alt={current.alt}
              className="size-full min-h-0 object-contain"
            />
            <div className="flex items-center gap-2 gutter py-4">
              <ViewerButton onClick={() => step(-1)}>
                {m.previous()}
              </ViewerButton>
              <ViewerButton onClick={() => step(1)}>{m.next()}</ViewerButton>
              <p aria-live="polite" className="px-3">
                {m.media_position({ number: shown + 1, total: all.length })}
              </p>
              <div className="ml-auto">
                <ViewerButton onClick={() => viewer.current?.close()}>
                  {m.close()}
                </ViewerButton>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </>
  )
}

function ViewerButton(props: { onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      className="min-h-12 rounded-button bg-film px-5 font-bold text-film-ink"
      {...props}
    />
  )
}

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
