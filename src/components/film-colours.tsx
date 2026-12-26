import type { ComponentProps, CSSProperties } from 'react'

import { usePalette } from '@/lib/use-palette'

/** Gives its content the colours of a poster: `bg-film`, `text-film-ink`, `bg-film-deep`. */
export function FilmColours({
  poster,
  className = '',
  ...props
}: ComponentProps<'div'> & { poster: string | null }) {
  const palette = usePalette(poster)
  const style = palette && {
    '--film': palette.film,
    '--film-ink': palette.ink,
    '--film-deep': palette.deep,
  }
  return (
    <div
      {...props}
      className={`bg-film text-film-ink film-colours ${className}`}
      style={style as CSSProperties}
    />
  )
}
