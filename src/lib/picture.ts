import { imageUrl } from './image'
import { shareFile } from './share'

const WIDTH = 1080
const HEIGHT = 1350
const EDGE = 72
const GAP = 24
const BOTTOM = HEIGHT - EDGE
/** Posters on a page of the year in review. */
const CARDS = 3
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
  const picture = await start(films.map(({ poster }) => poster))
  if (!picture) return
  const { pen, posters, write, enlarge } = picture
  const height = films.length === 1 ? 800 : 684
  const width = (height * 2) / 3
  posters.forEach((poster, i) => {
    if (!poster) return
    pen.save()
    pen.beginPath()
    pen.roundRect(EDGE + i * (width + GAP), EDGE, width, height, 36)
    pen.clip()
    pen.drawImage(poster, EDGE + i * (width + GAP), EDGE, width, height)
    pen.restore()
  })
  const facts = lines.filter(Boolean)
  facts.forEach((line, i) => {
    write(line, 40, BOTTOM - 74 - (facts.length - 1 - i) * 50)
  })
  const top = EDGE + height + 40
  const room = BOTTOM - 74 - facts.length * 50 - 16 - top
  enlarge(films.map((film) => film.title).join(' + '), top, room)
  await picture.share()
}

/** A page of the year in review: posters like a hand of cards, and what it says. */
export async function shareYearPage(page: {
  heading: string
  figure: string
  label: string
  lines: string[]
  posters: (string | null)[]
}) {
  const picture = await start(page.posters.slice(0, CARDS))
  if (!picture) return
  const { pen, posters, write, enlarge } = picture
  write(page.heading, 40, EDGE + 30)
  const height = 500
  const width = (height * 2) / 3
  const cards = posters.filter((poster) => poster !== null)
  const middle = (cards.length - 1) / 2
  // The first one lies on top.
  for (const [i, poster] of [...cards.entries()].reverse()) {
    pen.save()
    pen.translate(
      WIDTH / 2 + (i - middle) * 215,
      415 + Math.abs(i - middle) * 24,
    )
    pen.rotate((i - middle) * 0.11)
    pen.shadowColor = 'rgb(0 0 0 / 40%)'
    pen.shadowBlur = 36
    pen.beginPath()
    pen.roundRect(-width / 2, -height / 2, width, height, 28)
    pen.fill()
    pen.shadowColor = 'transparent'
    pen.clip()
    pen.drawImage(poster, -width / 2, -height / 2, width, height)
    pen.restore()
  }
  const lines = page.lines.flatMap((line) => {
    pen.font = `700 36px ${FONT}`
    return wrap(line, (text) => pen.measureText(text).width)
  })
  const end = BOTTOM - 84 - lines.length * 48
  lines.forEach((line, i) => {
    write(line, 36, end + (i + 1) * 48)
  })
  const top = cards.length > 0 ? 730 : 200
  const used = enlarge(page.figure, top, end - 90 - top, 280)
  write(page.label, 46, top + used + 56)
  await picture.share()
}

/** The canvas in the colours of the first poster, with the names at its foot. */
async function start(wanted: (string | null)[]) {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const pen = canvas.getContext('2d')
  if (!pen) return
  const [colours, ...posters] = await Promise.all([
    wanted[0]
      ? window.posterColours.read(imageUrl(wanted[0], 'w92'))
      : undefined,
    ...wanted.map((poster) => (poster ? loadImage(poster) : null)),
    document.fonts.load(`700 100px ${FONT}`),
  ])
  pen.fillStyle = colours?.film ?? '#3f3c40'
  pen.fillRect(0, 0, WIDTH, HEIGHT)
  pen.fillStyle = colours?.ink ?? '#f7f4f6'

  const use = (size: number) => {
    pen.font = `700 ${size}px ${FONT}`
    pen.letterSpacing = `${-size * 0.04}px`
  }
  const write = (text: string, size: number, y: number, right = false) => {
    use(size)
    pen.textAlign = right ? 'right' : 'left'
    pen.fillText(text, right ? WIDTH - EDGE : EDGE, y)
  }
  /** Writes as large as the room allows and returns the height used. */
  const enlarge = (text: string, top: number, room: number, largest = 150) => {
    const widthOf = (text: string) => pen.measureText(text).width
    let size = largest
    let rows = [text]
    do {
      size -= 6
      use(size)
      rows = wrap(text, widthOf)
    } while (
      size > 40 &&
      (rows.length * size * 0.96 > room ||
        rows.some((row) => widthOf(row) > WIDTH - 2 * EDGE))
    )
    rows.forEach((row, i) => {
      write(row, size, top + size * 0.8 + i * size * 0.96)
    })
    return rows.length * size * 0.96
  }
  write('Movie Night', 34, BOTTOM)
  write('TMDB', 34, BOTTOM, true)
  return {
    pen,
    write,
    enlarge,
    posters: posters
      .map((one) => (one instanceof ImageBitmap ? one : null))
      // The fonts are the last answer.
      .slice(0, wanted.length),
    async share() {
      const blob = await new Promise<Blob | null>((done) =>
        canvas.toBlob(done, 'image/jpeg', 0.92),
      )
      if (!blob) return
      await shareFile(new File([blob], 'movie-night.jpg', { type: blob.type }))
    },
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
