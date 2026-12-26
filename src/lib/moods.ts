import { m } from '@/paraglide/messages.js'

interface Mood {
  label: () => string
  /** Any of these genres will do. */
  genres: number[]
  /** None of these. */
  without: number[]
}

const ACTION = 28
const ADVENTURE = 12
const ANIMATION = 16
const COMEDY = 35
const CRIME = 80
const DOCUMENTARY = 99
const DRAMA = 18
const FAMILY = 10751
const FANTASY = 14
const HISTORY = 36
const HORROR = 27
const MUSIC = 10402
const MYSTERY = 9648
const ROMANCE = 10749
const SCIFI = 878
const THRILLER = 53
const WAR = 10752

/** What people say they are in the mood for, as rules over TMDB's genres. */
export const moods = {
  laugh: {
    label: m.mood_laugh,
    genres: [COMEDY],
    without: [HORROR, WAR, THRILLER, FAMILY, DRAMA],
  },
  tense: {
    label: m.mood_tense,
    genres: [THRILLER, MYSTERY],
    without: [HORROR, COMEDY, FAMILY, ANIMATION],
  },
  thrill: {
    label: m.mood_thrill,
    genres: [ACTION, ADVENTURE],
    without: [ROMANCE, HORROR, FAMILY],
  },
  wonder: {
    label: m.mood_wonder,
    genres: [SCIFI, FANTASY],
    without: [HORROR, CRIME, COMEDY, ACTION],
  },
  moved: {
    label: m.mood_moved,
    genres: [DRAMA, ROMANCE],
    without: [ACTION, HORROR, THRILLER, SCIFI, CRIME, COMEDY],
  },
  cosy: {
    label: m.mood_cosy,
    genres: [FAMILY],
    without: [HORROR, THRILLER, WAR, CRIME],
  },
  scared: {
    label: m.mood_scared,
    genres: [HORROR],
    without: [COMEDY, ANIMATION],
  },
  think: {
    label: m.mood_think,
    genres: [DOCUMENTARY, HISTORY],
    without: [ACTION, HORROR, COMEDY, FAMILY, MUSIC],
  },
} satisfies Record<string, Mood>

export type MoodName = keyof typeof moods
export const moodNames = Object.keys(moods) as [MoodName, ...MoodName[]]

export const fitsMood = (genres: number[], name: MoodName | undefined) => {
  if (!name) return true
  const mood: Mood = moods[name]
  return (
    mood.genres.some((genre) => genres.includes(genre)) &&
    !mood.without.some((genre) => genres.includes(genre))
  )
}
