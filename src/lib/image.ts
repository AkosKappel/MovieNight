/** Sizes TMDB offers for the image types we show. */
type WidthSize = 'w92' | 'w185' | 'w300' | 'w342' | 'w500' | 'w780' | 'w1280'
type ImageSize = WidthSize | 'h632'

/** Fills the size into an image address such as `https://image.tmdb.org/t/p/{size}/x.jpg`. */
export function imageUrl(image: string, size: ImageSize) {
  return image.replace('{size}', size)
}

export function imageSet(image: string, sizes: WidthSize[]) {
  // The invented titles have one drawing for all sizes.
  if (!image.includes('{size}')) return undefined
  return sizes
    .map((size) => `${imageUrl(image, size)} ${size.slice(1)}w`)
    .join(', ')
}

/** Portraits come in other sizes than posters; h632 is 421 pixels wide. */
export const photoSet = (photo: string) =>
  `${imageUrl(photo, 'w185')} 185w, ${imageUrl(photo, 'h632')} 421w`
