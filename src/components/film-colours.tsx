import type { ComponentProps, CSSProperties } from 'react'

import { imageUrl } from '@/lib/image'
import { usePalette } from '@/lib/use-palette'

/** Gives its content the colours of a poster: `bg-film`, `text-film-ink`, `bg-film-deep`. */
export function FilmColours({
  poster,
  className = '',
  ...props
}: ComponentProps<'div'> & { poster: string | null }) {
  const src = poster ? imageUrl(poster, 'w92') : undefined
  const palette = usePalette(src)
  const style = palette && {
    '--film': palette.film,
    '--film-ink': palette.ink,
    '--film-deep': palette.deep,
  }
  return (
    <div
      {...props}
      data-poster={src}
      // The script in the page may have set the colours already.
      suppressHydrationWarning
      className={`bg-film text-film-ink film-colours ${className}`}
      style={style as CSSProperties}
    />
  )
}
