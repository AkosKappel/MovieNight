import { expect, test } from 'vitest'

import { festivalColours } from '@/components/festival-art'
import { createPaletteFrom } from './palette'
import { type PosterColours, posterColoursScript } from './poster-colours'

const paletteFrom = createPaletteFrom()

const rgb = (hex: string) =>
  [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))
const fill = (color: string, count: number) =>
  Array.from({ length: count }, () => [...rgb(color), 255]).flat()

function contrast(one: string, two: string) {
  const luminance = (hex: string) => {
    const [r, g, b] = rgb(hex).map((value) => {
      const c = value / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const [dark, light] = [luminance(one), luminance(two)].sort((a, b) => a - b)
  return (light + 0.05) / (dark + 0.05)
}

test('text stays readable whatever the poster', () => {
  for (let r = 0; r <= 255; r += 17) {
    for (let g = 0; g <= 255; g += 17) {
      for (let b = 0; b <= 255; b += 17) {
        const { film, ink, deep } = paletteFrom([r, g, b, 255])
        const poster = `rgb(${r} ${g} ${b})`
        expect(contrast(film, ink), poster).toBeGreaterThanOrEqual(4.5)
        expect(contrast(deep, '#ffffff'), poster).toBeGreaterThanOrEqual(12)
      }
    }
  }
})

test('the dominant colour wins over a black background and a small accent', () => {
  const [r, g, b] = rgb(
    paletteFrom([
      ...fill('#000000', 600),
      ...fill('#0d4a5a', 300),
      ...fill('#c23b32', 20),
    ]).film,
  )
  expect(b).toBeGreaterThan(r)
  expect(g).toBeGreaterThan(r)
})

test('a black and white poster gets neutral colours', () => {
  const pixels = [...fill('#101010', 50), ...fill('#e8e8e8', 50)]
  expect(paletteFrom(pixels).film).toBe('#3f3c40')
  expect(paletteFrom([]).film).toBe('#3f3c40')
})

test('the script in the page works without anything around it', async () => {
  const pixels = fill('#0d4a5a', 2400)
  const card = {
    dataset: { poster: 'poster.jpg' },
    style: new Map<string, string>(),
  }
  const page = {
    querySelectorAll: () => [
      { ...card, style: { setProperty: card.style.set.bind(card.style) } },
    ],
    createElement: () => ({
      getContext: () => ({
        drawImage() {},
        getImageData: () => ({ data: pixels }),
      }),
    }),
  }
  class Picture {
    decode = async () => {}
  }
  const scope: { posterColours?: PosterColours } = {}
  new Function('window', 'document', 'Image', posterColoursScript)(
    scope,
    page,
    Picture,
  )
  const palette = await scope.posterColours?.read('poster.jpg')
  expect(palette).toEqual(paletteFrom(pixels))
  expect(Object.fromEntries(card.style)).toEqual({
    '--film': palette?.film,
    '--film-ink': palette?.ink,
    '--film-deep': palette?.deep,
  })
})

test('the colours of the seasons are readable too', () => {
  for (const [name, { film, ink, deep }] of Object.entries(festivalColours)) {
    expect(contrast(film, ink), name).toBeGreaterThanOrEqual(4.5)
    expect(contrast(deep, '#ffffff'), name).toBeGreaterThanOrEqual(12)
  }
})
