import { type ComponentProps, type CSSProperties, useEffect } from 'react'

import { imageUrl } from '@/lib/image'
import type { Palette } from '@/lib/palette'
import { usePalette } from '@/lib/use-palette'

/** Gives its content the colours of a poster: `bg-film`, `text-film-ink`, `bg-film-deep`. */
export function FilmColours({
  poster,
  colours,
  page = false,
  className = '',
  ...props
}: ComponentProps<'div'> & {
  poster: string | null
  /** Instead of those of a poster. */
  colours?: Palette
  /** The whole page wears the colours, header and scrollbar included. */
  page?: boolean
}) {
  const src = poster ? imageUrl(poster, 'w92') : undefined
  const read = usePalette(src)
  const palette = colours ?? read
  const style = palette && {
    '--film': palette.film,
    '--film-ink': palette.ink,
    '--film-deep': palette.deep,
  }
  const { film, ink } = palette ?? {}
  useEffect(() => {
    if (!page || !film || !ink) return
    const { style } = document.documentElement
    style.setProperty('--page', film)
    style.setProperty('--page-ink', ink)
    return () => {
      style.removeProperty('--page')
      style.removeProperty('--page-ink')
    }
  }, [page, film, ink])
  return (
    <div
      {...props}
      data-poster={src}
      // The script in the page may have set the colours already.
      suppressHydrationWarning
      className={`bg-film text-film-ink film-colours ${page ? 'film-page' : ''} ${className}`}
      style={style as CSSProperties}
    />
  )
}
