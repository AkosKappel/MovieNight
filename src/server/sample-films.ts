import below from '@/samples/deep.svg?url'
import daylight from '@/samples/desert.svg?url'
import glasshouse from '@/samples/glasshouse.svg?url'
import lighthouse from '@/samples/lighthouse.svg?url'
import person1 from '@/samples/person-1.svg?url'
import person2 from '@/samples/person-2.svg?url'
import person3 from '@/samples/person-3.svg?url'
import person4 from '@/samples/person-4.svg?url'
import person5 from '@/samples/person-5.svg?url'
import person6 from '@/samples/person-6.svg?url'
import type { Film, ListedFilm } from './tmdb/film'

// Invented films for development without a TMDB token. Never part of a build.

const people: [name: string, role: string | null, photo: string | null][] = [
  ['Ilse Marlow', 'The keeper', person1],
  ['Amara Dune', 'The passenger', person2],
  ['Tomas Reyk', 'Inspector Wren', person3],
  ['Sunniva Bright', 'The conductor', person4],
  ['Emil Okafor', 'Marguerite', person5],
  ['Petra Voss', 'The surveyor', person6],
  ['Joel Castellan', null, null],
  ['Niko Halloran', 'Dr Lund', person3],
  ['Mirela Stan', 'Young Ada', person2],
]

const common = {
  votes: 3120,
  certification: '12',
  cast: people.map(([name, character, photo], i) => ({
    id: i + 1,
    name,
    character,
    photo,
  })),
  availability: {
    link: 'https://www.themoviedb.org',
    stream: [
      { id: 1, name: 'Filmhaus', logo: null },
      { id: 2, name: 'Lumen', logo: null },
    ],
    rent: [{ id: 3, name: 'Kiosk', logo: null }],
    buy: [{ id: 3, name: 'Kiosk', logo: null }],
  },
  collection: null,
  trailerKey: null,
}

const films: Omit<Film, 'similar'>[] = [
  {
    ...common,
    id: 1,
    title: 'The Lighthouse Timetable',
    tagline: 'Every night, one train.',
    overview:
      'A station keeper on a remote coast notices that the last train always carries the same passenger, who never gets off. When the line is due to close, she boards it herself to find out where it goes.',
    year: 2019,
    runtime: 108,
    rating: 7.6,
    genres: ['Mystery', 'Drama'],
    poster: lighthouse,
    backdrop: lighthouse,
    // The video YouTube uses in its own player documentation.
    collection: { id: 1, name: 'The Coast Line Trilogy' },
    trailerKey: 'M7lc1UVf-VE',
    crew: [
      { id: 20, name: 'Ines Halvorsen', jobs: ['Director', 'Screenplay'] },
      { id: 21, name: 'Rafael Quint', jobs: ['Original Music Composer'] },
    ],
  },
  {
    ...common,
    id: 2,
    title: 'Nine Miles of Daylight',
    tagline: null,
    overview:
      'Two getaway drivers rob a small-town bank at noon and discover the only road out is closed until sunset. Nine miles, one car, and a sheriff who is in no hurry at all.',
    year: 2008,
    runtime: 94,
    rating: 7.2,
    genres: ['Comedy', 'Crime'],
    poster: daylight,
    backdrop: daylight,
    crew: [{ id: 21, name: 'Rafael Quint', jobs: ['Director'] }],
  },
  {
    ...common,
    id: 3,
    title: 'Glasshouse',
    tagline: null,
    overview:
      'A botanist is hired to save one plant in a private greenhouse. The owner will not say what it is, the last gardener left in a hurry, and something in there only flowers at night.',
    year: 2022,
    runtime: 117,
    rating: 7.9,
    certification: '15',
    genres: ['Thriller'],
    poster: glasshouse,
    backdrop: glasshouse,
    crew: [{ id: 22, name: 'Mirela Stan', jobs: ['Director', 'Writer'] }],
  },
  {
    ...common,
    id: 4,
    title: 'The Quiet Below',
    tagline: null,
    overview:
      'The last diver of a drowned research station follows a sound no one else can hear.',
    year: 2015,
    runtime: 126,
    rating: 7.4,
    genres: ['Adventure', 'Science fiction'],
    poster: below,
    backdrop: below,
    availability: { ...common.availability, stream: [] },
    crew: [{ id: 23, name: 'Sora Lindqvist', jobs: ['Director'] }],
  },
  {
    // Everything TMDB may not know.
    ...common,
    id: 5,
    title: 'Untitled Reel Found in a Projection Booth',
    tagline: null,
    overview: null,
    year: null,
    runtime: null,
    rating: null,
    votes: 0,
    certification: null,
    genres: [],
    poster: null,
    backdrop: null,
    cast: [],
    crew: [],
    availability: null,
  },
]

const listed: ListedFilm[] = films.map(
  ({ id, title, overview, year, rating, poster }) => ({
    id,
    title,
    overview,
    year,
    rating,
    poster,
  }),
)

export const sampleTrending = listed

export function sampleFilm(id: number): Film | undefined {
  const film = films.find((other) => other.id === id)
  return film && { ...film, similar: listed.filter((other) => other.id !== id) }
}
