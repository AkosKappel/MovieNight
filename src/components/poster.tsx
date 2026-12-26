import { useState } from 'react'

import { imageSet, imageUrl } from '@/lib/image'

/**
 * A film's poster, or an empty screen in a beam of light when there is none.
 * `transitionId` lets the poster travel between pages; it must be unique on a page.
 */
export function Poster({
  poster,
  sizes,
  eager = false,
  transitionId,
  className = '',
}: {
  poster: string | null
  sizes: string
  eager?: boolean
  transitionId?: string
  className?: string
}) {
  const style = transitionId
    ? { viewTransitionName: `poster-${transitionId}` }
    : undefined
  const [broken, setBroken] = useState<string>()
  if (!poster || broken === poster) {
    return (
      <div
        data-art=""
        className={`overflow-hidden bg-film-deep text-film ${className}`}
        style={style}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 200 300"
          preserveAspectRatio="xMidYMid slice"
          className="size-full"
        >
          <path d="M100 262 36 150h128z" fill="currentColor" opacity=".5" />
          <path d="M36 78h128v72H36z" fill="currentColor" />
          <circle cx="100" cy="262" r="5" fill="currentColor" />
        </svg>
      </div>
    )
  }
  return (
    <img
      data-art=""
      src={imageUrl(poster, 'w500')}
      srcSet={imageSet(poster, ['w185', 'w342', 'w500', 'w780'])}
      sizes={sizes}
      alt=""
      width={500}
      height={750}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : 'auto'}
      onError={() => setBroken(poster)}
      className={`object-cover ${className}`}
      style={style}
    />
  )
}
