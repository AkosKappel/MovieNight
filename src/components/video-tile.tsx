import { Play } from 'lucide-react'
import { useRef, useState } from 'react'

import { imageSet, imageUrl } from '@/lib/image'
import { m } from '@/paraglide/messages.js'
import { Modal } from './modal'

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
        <span className="absolute bottom-4 left-4 flex min-h-14 items-center gap-3 rounded-button bg-film pr-6 pl-5 font-bold duration-200 ease-settle group-hover:scale-105 motion-safe:transition-transform sm:bottom-5 sm:left-5">
          <Play className="fill-current" />
          {label}
        </span>
      </button>
      <Modal
        ref={dialog}
        title={title}
        onClose={() => setPlaying(false)}
        className="sm:w-[min(76rem,calc(100vw-2rem),calc((100dvh-10rem)*16/9))]"
      >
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
      </Modal>
    </>
  )
}
