import { useCallback, useSyncExternalStore } from 'react'

import { imageUrl } from './image'
import { type Palette, paletteFrom } from './palette'

const SAMPLE_WIDTH = 40
const SAMPLE_HEIGHT = 60

const palettes = new Map<string, Palette>()
const loading = new Map<string, Promise<void>>()

/** The poster's palette, or undefined on the server and until it is known. */
export function usePalette(poster: string | null) {
  return useSyncExternalStore(
    useCallback(
      (onChange) => {
        if (!poster || palettes.has(poster)) return () => {}
        let active = true
        load(poster).then(() => active && onChange())
        return () => {
          active = false
        }
      },
      [poster],
    ),
    () => (poster ? palettes.get(poster) : undefined),
    () => undefined,
  )
}

function load(poster: string) {
  let job = loading.get(poster)
  if (!job) {
    // Without colours the page keeps its neutral ones, so a failure is not an error.
    job = readPalette(poster)
      .then((palette) => void palettes.set(poster, palette))
      .catch(() => void loading.delete(poster))
    loading.set(poster, job)
  }
  return job
}

async function readPalette(poster: string) {
  const image = new Image()
  image.crossOrigin = 'anonymous'
  image.src = imageUrl(poster, 'w92')
  await image.decode()

  const canvas = document.createElement('canvas')
  canvas.width = SAMPLE_WIDTH
  canvas.height = SAMPLE_HEIGHT
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Canvas is not available')
  context.drawImage(image, 0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT)
  return paletteFrom(
    context.getImageData(0, 0, SAMPLE_WIDTH, SAMPLE_HEIGHT).data,
  )
}
