import { unzip } from './unzip'

export interface LetterboxdFilm {
  name: string
  year: number | null
}
export interface LetterboxdExport {
  watchlist: (LetterboxdFilm & { date: string })[]
  /** Without a date when only "watched" was ticked. */
  viewings: (LetterboxdFilm & { date: string | null; note: string })[]
  /** From 1 to 10; Letterboxd counts half stars. */
  ratings: (LetterboxdFilm & { rating: number })[]
  lists: { name: string; films: LetterboxdFilm[] }[]
}

/** One name for a film in every file of the export. */
export const filmName = ({ name, year }: LetterboxdFilm) =>
  `${name} (${year ?? '?'})`

/** The files Letterboxd offers under Settings, Data, "Export your data". */
export async function readExport(zip: ArrayBuffer): Promise<LetterboxdExport> {
  const files = await unzip(
    zip,
    (name) =>
      /^(watchlist|watched|diary|reviews|ratings)\.csv$/.test(name) ||
      /^lists\/[^/]+\.csv$/.test(name),
  )
  if (files.size === 0) throw new Error('Not a Letterboxd export')
  return toExport(files)
}

export function toExport(files: Map<string, string>): LetterboxdExport {
  const table = (name: string) => rowsOf(parseCsv(files.get(name) ?? ''))
  const film = (row: Row): LetterboxdFilm => ({
    name: row.Name,
    year: Number(row.Year) || null,
  })
  const day = (text: string | undefined) =>
    text && /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : null

  const place = (row: Row) => `${filmName(film(row))} ${row['Watched Date']}`
  const reviews = new Map(
    table('reviews.csv').map((row) => [place(row), row.Review ?? '']),
  )
  const diary = table('diary.csv')
  const inDiary = new Set(diary.map((row) => filmName(film(row))))
  return {
    watchlist: table('watchlist.csv').flatMap((row) => {
      const date = day(row.Date)
      return date ? { ...film(row), date } : []
    }),
    viewings: [
      ...diary.map((row) => ({
        ...film(row),
        date: day(row['Watched Date']) ?? day(row.Date),
        note: plainText(reviews.get(place(row)) ?? ''),
      })),
      ...table('watched.csv')
        .map(film)
        .filter((one) => !inDiary.has(filmName(one)))
        .map((one) => ({
          ...one,
          date: null,
          // A review without a day is kept under an empty one.
          note: plainText(reviews.get(`${filmName(one)} `) ?? ''),
        })),
    ],
    ratings: table('ratings.csv').flatMap((row) => {
      const rating = Math.round(Number(row.Rating) * 2)
      return rating >= 1 && rating <= 10 ? { ...film(row), rating } : []
    }),
    lists: [...files]
      .filter(([name]) => name.startsWith('lists/'))
      .map(([name, content]) => toList(name, parseCsv(content))),
  }
}

/** A list file holds two tables: one row about the list, then its films. */
function toList(file: string, lines: string[][]) {
  const about = lines.findIndex((line) => line.includes('Name'))
  const films = lines.findIndex((line) => line.includes('Position'))
  return {
    name:
      rowsOf(lines.slice(about, films))[0]?.Name ||
      file.replace(/^lists\/|\.csv$/g, ''),
    films:
      films < 0
        ? []
        : rowsOf(lines.slice(films)).map((row) => ({
            name: row.Name,
            year: Number(row.Year) || null,
          })),
  }
}

type Row = Record<string, string>

/** Reads columns by their heading, so new or moved ones do no harm. */
function rowsOf([head, ...lines]: string[][]): Row[] {
  if (!head) return []
  return lines
    .map((line) =>
      Object.fromEntries(head.map((name, i) => [name, line[i] ?? ''])),
    )
    .filter((row) => row.Name)
}

/** Reviews may hold a little HTML. Notes are plain text. */
const plainText = (html: string) =>
  html
    .replace(/<br\s*\/?>|<\/p>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .trim()

/** Fields in quotes may hold commas, line breaks and doubled quotes. */
export function parseCsv(text: string) {
  const lines: string[][] = []
  let line: string[] = []
  const field = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r?\n|$)/y
  field.lastIndex = text.startsWith('\uFEFF') ? 1 : 0
  while (field.lastIndex < text.length) {
    const match = field.exec(text)
    if (!match) throw new Error('Broken CSV')
    line.push(match[1]?.replaceAll('""', '"') ?? match[2])
    if (match[3] !== ',') {
      if (line.some(Boolean)) lines.push(line)
      line = []
    }
  }
  if (line.some(Boolean)) lines.push(line)
  return lines
}
