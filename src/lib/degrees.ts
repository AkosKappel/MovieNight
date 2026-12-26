/** A person or a film on the way from one actor to the other. */
export interface Step {
  type: 'person' | 'film'
  id: number
  name: string
  year?: number | null
  image: string | null
}

const DAY = 24 * 60 * 60 * 1000
const FIRST_DAY = '2026-12-26'

/**
 * Actors as TMDB numbers, and the fewest films known to join them. Chosen by hand
 * from well-known names; every pair was checked to have a way of that length.
 */
const pairs = [
  [2231, 31, 2], // Samuel L. Jackson, Tom Hanks
  [1038, 6384, 2], // Jodie Foster, Keanu Reeves
  [4070, 62, 3], // Grace Kelly, Bruce Willis
  [1190668, 2405, 2], // Timothée Chalamet, Audrey Tautou
  [112, 2395, 2], // Cate Blanchett, Whoopi Goldberg
  [1532, 4111, 3], // Bill Murray, Ingrid Bergman
  [4070, 1932, 2], // Grace Kelly, Audrey Hepburn
  [31, 16757, 2], // Tom Hanks, Sophia Loren
  [505710, 20738, 3], // Zendaya, Song Kang-ho
  [1190668, 10980, 2], // Timothée Chalamet, Daniel Radcliffe
  [1158, 2405, 2], // Al Pacino, Audrey Tautou
  [139, 35742, 3], // Uma Thurman, Shah Rukh Khan
  [2395, 190, 2], // Whoopi Goldberg, Clint Eastwood
  [19492, 62, 2], // Viola Davis, Bruce Willis
  [3149, 955, 3], // Marilyn Monroe, Penélope Cruz
  [139, 505710, 2], // Uma Thurman, Zendaya
  [1003, 8293, 2], // Jean Reno, Marion Cotillard
  [1932, 2405, 3], // Audrey Hepburn, Audrey Tautou
  [62, 854, 2], // Bruce Willis, James Stewart
  [78423, 5676, 2], // Omar Sy, Marcello Mastroianni
  [5064, 35742, 3], // Meryl Streep, Shah Rukh Khan
  [1019, 18897, 2], // Mads Mikkelsen, Jackie Chan
  [1158, 8293, 2], // Al Pacino, Marion Cotillard
  [78423, 3149, 3], // Omar Sy, Marilyn Monroe
  [6193, 1373737, 2], // Leonardo DiCaprio, Florence Pugh
  [206, 5292, 2], // Jim Carrey, Denzel Washington
  [1337, 1158, 3], // Tony Leung Chiu-wai, Al Pacino
  [139, 36592, 2], // Uma Thurman, Saoirse Ronan
  [1327, 6193, 2], // Ian McKellen, Leonardo DiCaprio
  [955, 4110, 3], // Penélope Cruz, Humphrey Bogart
  [18897, 5064, 2], // Jackie Chan, Meryl Streep
  [5292, 1373737, 2], // Denzel Washington, Florence Pugh
  [35742, 16757, 3], // Shah Rukh Khan, Sophia Loren
  [78423, 6193, 2], // Omar Sy, Leonardo DiCaprio
  [5676, 1003, 2], // Marcello Mastroianni, Jean Reno
  [1337, 5292, 3], // Tony Leung Chiu-wai, Denzel Washington
  [2395, 18897, 2], // Whoopi Goldberg, Jackie Chan
  [1932, 3, 2], // Audrey Hepburn, Harrison Ford
  [955, 7450, 3], // Penélope Cruz, Toshirō Mifune
  [6193, 5292, 2], // Leonardo DiCaprio, Denzel Washington
  [1038, 854, 2], // Jodie Foster, James Stewart
  [112, 4070, 3], // Cate Blanchett, Grace Kelly
  [1327, 10980, 2], // Ian McKellen, Daniel Radcliffe
  [16757, 2157, 2], // Sophia Loren, Robin Williams
  [3149, 505710, 3], // Marilyn Monroe, Zendaya
  [10990, 2231, 2], // Emma Watson, Samuel L. Jackson
  [10205, 5676, 2], // Sigourney Weaver, Marcello Mastroianni
  [8293, 4070, 3], // Marion Cotillard, Grace Kelly
  [19492, 1158, 2], // Viola Davis, Al Pacino
  [3, 2405, 2], // Harrison Ford, Audrey Tautou
  [1003, 4110, 3], // Jean Reno, Humphrey Bogart
  [139, 1327, 2], // Uma Thurman, Ian McKellen
  [10990, 112, 2], // Emma Watson, Cate Blanchett
  [4111, 78423, 3], // Ingrid Bergman, Omar Sy
  [3, 854, 2], // Harrison Ford, James Stewart
  [1532, 3131, 2], // Bill Murray, Antonio Banderas
  [4110, 10990, 3], // Humphrey Bogart, Emma Watson
  [19492, 10205, 2], // Viola Davis, Sigourney Weaver
  [4111, 1003, 2], // Ingrid Bergman, Jean Reno
  [112, 35742, 3], // Cate Blanchett, Shah Rukh Khan
] as const

/** The puzzle of a day such as "2026-12-26". The pairs come round again. */
export function puzzleOf(day: string) {
  const number = Math.round((Date.parse(day) - Date.parse(FIRST_DAY)) / DAY)
  const [from, to, best] =
    pairs[((number % pairs.length) + pairs.length) % pairs.length]
  return { from, to, best }
}

export const filmsIn = (path: Step[]) =>
  path.filter(({ type }) => type === 'film').length
