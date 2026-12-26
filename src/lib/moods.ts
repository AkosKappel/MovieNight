import { m } from '@/paraglide/messages.js'
import type { Kind } from './browse'

interface Rule {
  /** Any of these genres will do. */
  genres: number[]
  /** None of these. */
  without: number[]
}
interface Mood extends Rule {
  label: () => string
  /** Shows have genres of their own. Without this, the mood is for films only. */
  tv?: Rule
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

const TV_ACTION = 10759
const TV_KIDS = 10762
const TV_REALITY = 10764
const TV_SCIFI = 10765
const TV_POLITICS = 10768

/** What people say they are in the mood for, as rules over TMDB's genres. */
export const moods = {
  laugh: {
    label: m.mood_laugh,
    genres: [COMEDY],
    without: [HORROR, WAR, THRILLER, FAMILY, DRAMA],
    tv: { genres: [COMEDY], without: [DRAMA, CRIME, TV_KIDS, ANIMATION] },
  },
  tense: {
    label: m.mood_tense,
    genres: [THRILLER, MYSTERY],
    without: [HORROR, COMEDY, FAMILY, ANIMATION],
    tv: { genres: [CRIME, MYSTERY], without: [COMEDY, ANIMATION, FAMILY] },
  },
  thrill: {
    label: m.mood_thrill,
    genres: [ACTION, ADVENTURE],
    without: [ROMANCE, HORROR, FAMILY],
    tv: { genres: [TV_ACTION], without: [COMEDY, FAMILY, TV_KIDS] },
  },
  wonder: {
    label: m.mood_wonder,
    genres: [SCIFI, FANTASY],
    without: [HORROR, CRIME, COMEDY, ACTION],
    tv: { genres: [TV_SCIFI], without: [COMEDY, CRIME, TV_KIDS] },
  },
  moved: {
    label: m.mood_moved,
    genres: [DRAMA, ROMANCE],
    without: [ACTION, HORROR, THRILLER, SCIFI, CRIME, COMEDY],
    tv: {
      genres: [DRAMA],
      without: [TV_ACTION, CRIME, MYSTERY, TV_SCIFI, COMEDY],
    },
  },
  cosy: {
    label: m.mood_cosy,
    genres: [FAMILY],
    without: [HORROR, THRILLER, WAR, CRIME],
    tv: { genres: [FAMILY], without: [CRIME, TV_POLITICS] },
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
    tv: { genres: [DOCUMENTARY, TV_POLITICS], without: [COMEDY, TV_REALITY] },
  },
} satisfies Record<string, Mood>

export type MoodName = keyof typeof moods
export const moodNames = Object.keys(moods) as [MoodName, ...MoodName[]]

/** What a mood asks for, if it is one for this kind. */
export function ruleOf(kind: Kind, name: MoodName | undefined) {
  if (!name) return undefined
  const mood: Mood = moods[name]
  return kind === 'film' ? mood : mood.tv
}

export const fitsMood = (
  genres: number[],
  name: MoodName | undefined,
  kind: Kind = 'film',
) => {
  const rule = ruleOf(kind, name)
  return (
    !rule ||
    (rule.genres.some((genre) => genres.includes(genre)) &&
      !rule.without.some((genre) => genres.includes(genre)))
  )
}
