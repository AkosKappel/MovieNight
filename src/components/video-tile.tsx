import { useRef, useState } from 'react'

import { imageSet, imageUrl } from '@/lib/image'
import { m } from '@/paraglide/messages.js'

/** YouTube is contacted only after a click. */
export function VideoTile({
  videoKey,
  title,
  image,
  label = m.play_trailer(),
}: {
  videoKey: string
  title: string
  image: string | null
  label?: string
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [playing, setPlaying] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setPlaying(true)
          dialog.current?.showModal()
        }}
        className="group relative block aspect-video w-full overflow-hidden rounded-art bg-film text-film-ink"
      >
        {image && (
          <img
            src={imageUrl(image, 'w780')}
            srcSet={imageSet(image, ['w780', 'w1280'])}
            sizes="(min-width: 1024px) 60vw, 100vw"
            alt=""
            loading="lazy"
            className="size-full object-cover duration-700 ease-settle group-hover:scale-103 motion-safe:transition-transform"
          />
        )}
        <span className="absolute bottom-4 left-4 flex min-h-14 items-center gap-3 rounded-button bg-film pr-6 pl-5 font-bold sm:bottom-5 sm:left-5">
          <svg aria-hidden="true" viewBox="0 0 14 16" className="h-4">
            <path d="M0 0v16l14-8z" fill="currentColor" />
          </svg>
          {label}
        </span>
      </button>
      <dialog
        ref={dialog}
        aria-label={title}
        onClose={() => setPlaying(false)}
        className="m-auto w-[min(72rem,calc(100vw-2rem),calc((100dvh-8rem)*16/9))] max-w-none overflow-visible bg-transparent text-white backdrop:bg-black/85"
      >
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          className="mb-3 ml-auto block min-h-11 rounded-button bg-white px-5 font-bold text-black"
        >
          {m.close()}
        </button>
        <div className="aspect-video overflow-hidden rounded-art bg-black">
          {playing && (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoKey)}?autoplay=1`}
              title={title}
              allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
              className="size-full"
            />
          )}
        </div>
      </dialog>
    </>
  )
}
