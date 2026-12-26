import { ofDay } from './daily'

/**
 * Films as TMDB numbers, chosen by hand: known to nearly everyone, with a picture
 * that does not show the title.
 */
const films = [
  771, // Home Alone
  275, // Fargo
  578, // Jaws
  545611, // Everything Everywhere All at Once
  238, // The Godfather
  22, // Pirates of the Caribbean: The Curse of the Black Pearl
  280, // Terminator 2: Judgment Day
  550, // Fight Club
  475557, // Joker
  14160, // Up
  2062, // Ratatouille
  120467, // The Grand Budapest Hotel
  744, // Top Gun
  1366, // Rocky
  807, // Se7en
  1417, // Pan's Labyrinth
  438631, // Dune
  194, // Amélie
  19995, // Avatar
  78, // Blade Runner
  8587, // The Lion King
  274, // The Silence of the Lambs
  496243, // Parasite
  87827, // Life of Pi
  620, // Ghostbusters
  11, // Star Wars
  603, // The Matrix
  62, // 2001: A Space Odyssey
  85, // Raiders of the Lost Ark
  313369, // La La Land
  808, // Shrek
  49047, // Gravity
  157336, // Interstellar
  354912, // Coco
  637, // Life Is Beautiful
  68718, // Django Unchained
  346698, // Barbie
  630, // The Wizard of Oz
  155, // The Dark Knight
  8358, // Cast Away
  862, // Toy Story
  98, // Gladiator
  562, // Die Hard
  597, // Titanic
  44214, // Black Swan
  289, // Casablanca
  76341, // Mad Max: Fury Road
  872585, // Oppenheimer
  4935, // Howl's Moving Castle
  114, // Pretty Woman
  115, // The Big Lebowski
  88, // Dirty Dancing
  120, // The Lord of the Rings: The Fellowship of the Ring
  12, // Finding Nemo
  424694, // Bohemian Rhapsody
  137, // Groundhog Day
  872, // Singin' in the Rain
  329, // Jurassic Park
  18, // The Fifth Element
  162, // Edward Scissorhands
  13, // Forrest Gump
  10681, // WALL·E
  24, // Kill Bill: Vol. 1
  239, // Some Like It Hot
  621, // Grease
  694, // The Shining
  105, // Back to the Future
  37165, // The Truman Show
  244786, // Whiplash
  27205, // Inception
  286217, // The Martian
  601, // E.T. the Extra-Terrestrial
  627, // Trainspotting
  348, // Alien
  680, // Pulp Fiction
  539, // Psycho
  129, // Spirited Away
  671, // Harry Potter and the Philosopher's Stone
] as const

export const filmOf = (day: string) => ofDay(films, day)

export const TRIES = 6
/** Pixels across the picture before each try; none for all of them. */
const WIDTHS = [3, 8, 16, 28, 52, 110]

export interface Guess {
  /** Missing when the player asked for the next clue instead. */
  id?: number
  title?: string
  year?: number | null
}

/** Where a game stands. */
export function gameOf(film: number, guesses: Guess[]) {
  const found = guesses.some(({ id }) => id === film)
  const over = found || guesses.length >= TRIES
  return {
    found,
    over,
    /** Clues in words, one more after every miss. */
    clues: guesses.length,
    width: over ? null : WIDTHS[guesses.length],
  }
}

/** Such as "🟥🟥🟩", which tells how it went and not what it was. */
export const marksOf = (film: number, guesses: Guess[]) =>
  guesses.map(({ id }) => (id === film ? '🟩' : id ? '🟥' : '⬜')).join('')
