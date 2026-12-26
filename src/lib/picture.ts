import { imageUrl } from './image'
import { shareFile } from './share'

const WIDTH = 1080
const HEIGHT = 1350
const EDGE = 72
const GAP = 24
const FONT = '"Familjen Grotesk Variable", sans-serif'

interface PictureFilm {
  title: string
  poster: string | null
}

/**
 * Shares one or two films as a picture in the colours of the first poster.
 * Drawn in the browser, because drawing on the server costs more CPU time than a
 * request may use.
 */
export async function sharePicture(films: PictureFilm[], lines: string[]) {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const pen = canvas.getContext('2d')
  if (!pen) return
  const [first] = films
  const [colours, ...posters] = await Promise.all([
    first.poster
      ? window.posterColours.read(imageUrl(first.poster, 'w92'))
      : undefined,
    ...films.map(({ poster }) => (poster ? loadImage(poster) : null)),
    document.fonts.load(`700 100px ${FONT}`),
  ])
  pen.fillStyle = colours?.film ?? '#3f3c40'
  pen.fillRect(0, 0, WIDTH, HEIGHT)

  const height = films.length === 1 ? 800 : 684
  const width = (height * 2) / 3
  films.forEach((_, i) => {
    const poster = posters[i]
    if (!(poster instanceof ImageBitmap)) return
    pen.save()
    pen.beginPath()
    pen.roundRect(EDGE + i * (width + GAP), EDGE, width, height, 36)
    pen.clip()
    pen.drawImage(poster, EDGE + i * (width + GAP), EDGE, width, height)
    pen.restore()
  })

  pen.fillStyle = colours?.ink ?? '#f7f4f6'
  const write = (text: string, size: number, y: number, right = false) => {
    pen.font = `700 ${size}px ${FONT}`
    pen.letterSpacing = `${-size * 0.04}px`
    pen.textAlign = right ? 'right' : 'left'
    pen.fillText(text, right ? WIDTH - EDGE : EDGE, y)
  }
  const bottom = HEIGHT - EDGE
  write('Movie Night', 34, bottom)
  write('TMDB', 34, bottom, true)
  const facts = lines.filter(Boolean)
  facts.forEach((line, i) => {
    write(line, 40, bottom - 74 - (facts.length - 1 - i) * 50)
  })
  const top = EDGE + height + 40
  const room = bottom - 74 - facts.length * 50 - 16 - top
  const title = films.map((film) => film.title).join(' + ')
  let size = 150
  let rows = [title]
  do {
    size -= 6
    pen.font = `700 ${size}px ${FONT}`
    pen.letterSpacing = `${-size * 0.04}px`
    rows = wrap(title, (text) => pen.measureText(text).width)
  } while (
    size > 40 &&
    (rows.length * size * 0.96 > room ||
      rows.some((row) => pen.measureText(row).width > WIDTH - 2 * EDGE))
  )
  rows.forEach((row, i) => {
    write(row, size, top + size * 0.8 + i * size * 0.96)
  })

  const blob = await new Promise<Blob | null>((done) =>
    canvas.toBlob(done, 'image/jpeg', 0.92),
  )
  if (blob) {
    await shareFile(new File([blob], 'movie-night.jpg', { type: blob.type }))
  }
}

function wrap(text: string, widthOf: (text: string) => number) {
  const rows = ['']
  for (const word of text.split(' ')) {
    const longer = `${rows[rows.length - 1]} ${word}`.trim()
    if (widthOf(longer) <= WIDTH - 2 * EDGE) rows[rows.length - 1] = longer
    else rows.push(word)
  }
  return rows.filter(Boolean)
}

/** Null when the image does not load; the picture is drawn without it. */
async function loadImage(poster: string) {
  try {
    // The copy the page has shown lacks the header that lets a canvas be read.
    const answer = await fetch(imageUrl(poster, 'w780'), { cache: 'reload' })
    return await createImageBitmap(await answer.blob())
  } catch {
    return null
  }
}
