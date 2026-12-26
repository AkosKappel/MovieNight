/** The colours one film brings to the page, as hex values. */
export interface Palette {
  /** Large areas. */
  film: string
  /** Text and buttons on `film`, always readable. */
  ink: string
  /** Dark areas of the same hue, for white text. */
  deep: string
}

/**
 * Returns `paletteFrom`. Everything it needs is inside, because its source is
 * also written into the page, see poster-colours.ts.
 */
export function createPaletteFrom() {
  const HUE_BINS = 24

  /**
   * Finds the colour that dominates a poster and builds a palette around it.
   * `pixels` is RGBA data, as a canvas returns it. The lightness of the result is
   * limited to ranges where the text keeps a contrast of at least 4.5:1.
   */
  function paletteFrom(pixels: ArrayLike<number>): Palette {
    const bins = Array.from({ length: HUE_BINS }, () => ({
      weight: 0,
      l: 0,
      a: 0,
      b: 0,
    }))
    let count = 0

    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] < 128) continue
      count += 1
      const [l, a, b] = toOklab(pixels[i], pixels[i + 1], pixels[i + 2])
      const chroma = Math.hypot(a, b)
      // Black, white and grey say little about a poster.
      if (chroma < 0.03 || l < 0.18 || l > 0.97) continue
      const bin = bins[binOf(a, b)]
      // Vivid areas count more than large dull ones, light ones more than shadows.
      const weight = chroma ** 2 * l
      bin.weight += weight
      bin.l += l * weight
      bin.a += a * weight
      bin.b += b * weight
    }

    // Neighbouring bins count half, so a colour on a bin's edge is not split in two.
    const score = (i: number) =>
      bins[i].weight +
      (bins[(i + 1) % HUE_BINS].weight +
        bins[(i + HUE_BINS - 1) % HUE_BINS].weight) /
        2
    let best = 0
    for (let i = 1; i < HUE_BINS; i++) if (score(i) > score(best)) best = i

    const { weight, l, a, b } = bins[best]
    if (weight <= count * 0.00005) {
      return { film: '#3f3c40', ink: '#f7f4f6', deep: '#1b181c' }
    }

    const hue = Math.atan2(b, a)
    const lightness = l / weight
    const chroma = clamp(Math.hypot(a, b) / weight, 0.06, 0.17)
    const deep = toHex(0.23, Math.min(chroma, 0.06), hue)
    return lightness < 0.6
      ? {
          film: toHex(clamp(lightness, 0.36, 0.48), chroma, hue),
          ink: toHex(0.96, 0.025, hue),
          deep,
        }
      : {
          film: toHex(clamp(lightness, 0.7, 0.84), chroma, hue),
          ink: toHex(0.2, 0.04, hue),
          deep,
        }
  }

  function binOf(a: number, b: number) {
    const turn = Math.atan2(b, a) / (2 * Math.PI) + 1
    return Math.floor((turn % 1) * HUE_BINS) % HUE_BINS
  }

  const clamp = (value: number, min: number, max: number) =>
    Math.min(Math.max(value, min), max)

  // Conversions from https://bottosson.github.io/posts/oklab/

  function toOklab(red: number, green: number, blue: number) {
    const [r, g, b] = [red, green, blue].map((value) => {
      const c = value / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ]
  }

  /** Lowers the chroma until the colour exists in sRGB, so its lightness holds. */
  function toHex(lightness: number, chroma: number, hue: number): string {
    const a = chroma * Math.cos(hue)
    const b = chroma * Math.sin(hue)
    const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
    const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
    const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3
    const linear = [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ]
    if (chroma > 0.001 && linear.some((c) => c < -0.0005 || c > 1.0005)) {
      return toHex(lightness, chroma * 0.95, hue)
    }
    return `#${linear
      .map((value) => {
        const c = clamp(value, 0, 1)
        const encoded =
          c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055
        return Math.round(encoded * 255)
          .toString(16)
          .padStart(2, '0')
      })
      .join('')}`
  }

  return paletteFrom
}
