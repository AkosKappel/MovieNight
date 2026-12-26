import { useRef, useState } from 'react'

import { imageSet, imageUrl } from '@/lib/image'
import type { Media } from '@/server/tmdb/extras'
import { useShowAll } from './show-all'
import { Subpage } from './subpage'
import { TitleLink } from './title-link'
import { sectionHeading, textLink } from './title-sections'
import { VideoTile } from './video-tile'

type Picture = Media['backdrops'][number]

export function MediaPage({ title }: { title: Media }) {
  const { videos, backdrops, posters } = title
  const viewer = useRef<HTMLDialogElement>(null)
  const [shown, setShown] = useState(0)
  const pictures = [...backdrops, ...posters]
  const open = (index: number) => {
    setShown(index)
    viewer.current?.showModal()
  }

  return (
    <Subpage
      poster={title.poster}
      heading="Images and videos"
      back={
        <TitleLink title={title} className={textLink}>
          {title.title}
        </TitleLink>
      }
    >
      {pictures.length === 0 && videos.length === 0 && (
        <p className="gutter text-xl">TMDB has no images or videos yet.</p>
      )}
      <Videos videos={videos} backdrops={backdrops} />
      <Gallery
        heading="Images"
        pictures={backdrops}
        // The first one takes the place of four.
        limit={12}
        onOpen={open}
        className="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 sm:[&>:first-child]:col-span-2 sm:[&>:first-child]:row-span-2"
        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
      />
      <Gallery
        heading="Posters"
        pictures={posters}
        limit={12}
        onOpen={(index) => open(index + backdrops.length)}
        className="grid-cols-2 sm:grid-cols-4 lg:grid-cols-6"
        sizes="(min-width: 1024px) 17vw, (min-width: 640px) 25vw, 50vw"
      />
      <dialog
        ref={viewer}
        aria-label={`Images: ${title.title}`}
        onKeyDown={(event) => {
          const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
          if (step) setShown(wrap(shown + step, pictures.length))
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-film-deep p-0 text-white"
      >
        {pictures[shown] && (
          <div className="grid h-full grid-rows-[1fr_auto]">
            <img
              // A new element, so that the last picture does not linger.
              key={shown}
              src={imageUrl(
                pictures[shown].image,
                shown < backdrops.length ? 'w1280' : 'w780',
              )}
              alt={`${shown < backdrops.length ? 'Still' : 'Poster'} ${shown + 1} of ${pictures.length}`}
              className="size-full min-h-0 object-contain"
            />
            <div className="flex items-center gap-2 gutter py-4">
              <ViewerButton
                onClick={() => setShown(wrap(shown - 1, pictures.length))}
              >
                Previous
              </ViewerButton>
              <ViewerButton
                onClick={() => setShown(wrap(shown + 1, pictures.length))}
              >
                Next
              </ViewerButton>
              <p aria-live="polite" className="px-3">
                {shown + 1} of {pictures.length}
              </p>
              <div className="ml-auto">
                <ViewerButton onClick={() => viewer.current?.close()}>
                  Close
                </ViewerButton>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </Subpage>
  )
}

const wrap = (index: number, count: number) => (index + count) % count

function ViewerButton(props: { onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      className="min-h-12 rounded-button bg-film px-5 font-bold text-film-ink"
      {...props}
    />
  )
}

function Videos({ videos, backdrops }: Pick<Media, 'videos' | 'backdrops'>) {
  const { shown, button } = useShowAll(videos, 6)
  if (videos.length === 0) return null
  return (
    <section aria-labelledby="videos" className="grid gap-6 gutter">
      <h2 id="videos" className={sectionHeading}>
        Videos
      </h2>
      <ul className="grid gap-x-3 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((video, i) => (
          <li key={`${video.key}-${video.name}`}>
            <VideoTile
              videoKey={video.key}
              title={video.name}
              // YouTube's own previews would contact it before a click.
              image={backdrops[i % backdrops.length]?.image ?? null}
              label={`Play ${video.type.toLowerCase()}`}
            />
            <p className="mt-3 leading-tight font-bold">{video.name}</p>
          </li>
        ))}
      </ul>
      {button}
    </section>
  )
}

function Gallery({
  heading,
  pictures,
  limit,
  onOpen,
  className,
  sizes,
}: {
  heading: string
  pictures: Picture[]
  limit: number
  onOpen: (index: number) => void
  className: string
  sizes: string
}) {
  const { shown, button } = useShowAll(pictures, limit)
  if (pictures.length === 0) return null
  return (
    <section aria-label={heading} className="grid gap-6 gutter">
      <h2 className={sectionHeading}>{heading}</h2>
      <ul className={`grid gap-2.5 ${className}`}>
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
                sizes={sizes}
                alt={`${heading === 'Posters' ? 'Poster' : 'Still'} ${i + 1}`}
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
