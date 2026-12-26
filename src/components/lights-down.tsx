import { Lightbulb, Share2 } from 'lucide-react'
import type { RefObject } from 'react'

import { formatEnd, formatRuntime } from '@/lib/format'
import { imageSet, imageUrl } from '@/lib/image'
import { sharePicture } from '@/lib/picture'
import { useNow } from '@/lib/use-now'
import { m } from '@/paraglide/messages.js'
import type { AnyTitle } from './title-page'

type Film = Pick<
  AnyTitle,
  'title' | 'runtime' | 'availability' | 'backdrop' | 'poster'
>

/** The moment after choosing: everything but the title goes dark. */
export function LightsDown({
  film,
  ref,
}: {
  film: Film
  ref: RefObject<HTMLDialogElement | null>
}) {
  const now = useNow()
  const service = film.availability?.stream[0]?.name
  return (
    <dialog
      ref={ref}
      aria-label={film.title}
      className="lights-down m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-film text-white backdrop:bg-transparent"
    >
      <LightsDownArt film={film} />
      <div className="lights-down-text absolute inset-x-0 bottom-0 flex flex-wrap items-end gap-x-12 gap-y-5 px-[clamp(1.25rem,4vw,3.5rem)] pb-[max(2rem,5vh)]">
        <h2 className="flex-[1_1_60%] text-[clamp(3.25rem,min(11vw,20vh),11rem)] leading-[0.86] tracking-[-0.06em]">
          {film.title}
        </h2>
        {(service || film.runtime) && (
          <p className="text-xl leading-tight">
            {service && m.lights_on_service({ service })}
            {film.runtime && now && (
              <>
                {service && <br />}
                {m.lights_ends()}
                <strong className="block text-[3.4rem] leading-none tracking-[-0.05em]">
                  {formatEnd(now, film.runtime)}
                </strong>
              </>
            )}
          </p>
        )}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() =>
              sharePicture(
                [film],
                [
                  film.runtime ? formatRuntime(film.runtime) : '',
                  service ? m.lights_on_service({ service }) : '',
                ],
              )
            }
            className="flex min-h-14 items-center gap-2.5 rounded-button px-2 font-bold underline underline-offset-4"
          >
            <Share2 />
            {m.share_picture()}
          </button>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="flex min-h-14 items-center gap-2.5 rounded-button px-6 font-bold inset-ring-2 inset-ring-white hover:bg-white hover:text-black"
          >
            <Lightbulb />
            {m.lights_on()}
          </button>
        </div>
      </div>
    </dialog>
  )
}

function LightsDownArt({ film }: { film: Film }) {
  const image = film.backdrop ?? film.poster
  if (!image) return null
  return (
    <div className="lights-down-art absolute inset-0">
      <img
        src={imageUrl(image, 'w780')}
        srcSet={imageSet(image, film.backdrop ? ['w780', 'w1280'] : ['w780'])}
        sizes="100vw"
        alt=""
        loading="lazy"
        className="size-full object-cover"
      />
      <div className="absolute inset-0 bg-linear-to-b from-transparent from-20% to-film-deep to-95%" />
    </div>
  )
}
