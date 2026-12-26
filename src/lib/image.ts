/** Sizes TMDB offers for the image types we show. */
type ImageSize = 'w92' | 'w185' | 'w342' | 'w500' | 'w780' | 'w1280'

/** Fills the size into an image address such as `https://image.tmdb.org/t/p/{size}/x.jpg`. */
export function imageUrl(image: string, size: ImageSize) {
  return image.replace('{size}', size)
}

export function imageSet(image: string, sizes: ImageSize[]) {
  return sizes
    .map((size) => `${imageUrl(image, size)} ${size.slice(1)}w`)
    .join(', ')
}
