import { createPaletteFrom, type Palette } from './palette'

export interface PosterColours {
  known: Map<string, Palette>
  /** Undefined when the poster cannot be read; the page then stays neutral. */
  read: (src: string) => Promise<Palette | undefined>
}

declare global {
  interface Window {
    posterColours: PosterColours
  }
}

/** Uses nothing from outside itself but its argument, for the reason below. */
function start(paletteFrom: ReturnType<typeof createPaletteFrom>) {
  const width = 40
  const height = 60
  const known: PosterColours['known'] = new Map()
  const loading = new Map<string, Promise<Palette | undefined>>()

  async function load(src: string) {
    try {
      const image = new Image()
      image.crossOrigin = 'anonymous'
      image.src = src
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d', { willReadFrequently: true })
      if (!context) return
      context.drawImage(image, 0, 0, width, height)
      const palette = paletteFrom(
        context.getImageData(0, 0, width, height).data,
      )
      known.set(src, palette)
      return palette
    } catch {
      // Another try is possible later.
      loading.delete(src)
    }
  }

  function read(src: string) {
    const job = loading.get(src) ?? load(src)
    loading.set(src, job)
    return job
  }

  window.posterColours = { known, read }

  for (const element of document.querySelectorAll<HTMLElement>(
    '[data-poster]',
  )) {
    const src = element.dataset.poster
    if (!src) continue
    read(src).then((palette) => {
      // By now the element may show another title.
      if (!palette || element.dataset.poster !== src) return
      element.style.setProperty('--film', palette.film)
      element.style.setProperty('--film-ink', palette.ink)
      element.style.setProperty('--film-deep', palette.deep)
    })
  }
}

/**
 * Written into the page itself, so that posters bring their colours before the
 * app has loaded. The app then goes on with the same `window.posterColours`.
 */
export const posterColoursScript = `(${start})((${createPaletteFrom})())`
