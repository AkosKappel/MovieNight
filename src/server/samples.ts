import {
  allowsFilters,
  type Filters,
  genres,
  genresOf,
  type Kind,
  type SubjectType,
} from '@/lib/browse'
import { fitsMood } from '@/lib/moods'
import { drawPoster, drawStill } from '@/samples/art'
import below from '@/samples/deep.svg?no-inline'
import daylight from '@/samples/desert.svg?no-inline'
import glasshouse from '@/samples/glasshouse.svg?no-inline'
import lighthouse from '@/samples/lighthouse.svg?no-inline'
import person1 from '@/samples/person-1.svg?no-inline'
import person2 from '@/samples/person-2.svg?no-inline'
import person3 from '@/samples/person-3.svg?no-inline'
import person4 from '@/samples/person-4.svg?no-inline'
import person5 from '@/samples/person-5.svg?no-inline'
import person6 from '@/samples/person-6.svg?no-inline'
import type { Source } from './source'
import { TmdbError } from './tmdb/client'
import type { Film } from './tmdb/film'
import type { ListedTitle } from './tmdb/shared'
import type { Show } from './tmdb/show'

// Invented titles for development without a TMDB token and for the end-to-end tests.
// Never part of a production build.

const PAGE = 20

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
  ['Ines Halvorsen', 'Voice on the radio', person4],
  ['Rafael Quint', 'Himself', null],
]
const cast = people.map(([name, role, photo], i) => ({
  id: i + 1,
  name,
  role,
  photo,
}))

const text = {
  film: 'Two strangers wait out one long night in a place neither of them meant to visit, and by morning only one of them still wants to leave.',
  tv: 'A small town keeps its secrets well, until a new arrival begins to write them down. Each season follows one of them to its source.',
}

type Row = [
  title: string,
  year: number | null,
  rating: number | null,
  runtime: number | null,
  genre: number | null,
  art?: string | null,
  overview?: string | null,
]
const filmRows: Row[] = [
  [
    'The Lighthouse Timetable',
    2019,
    7.6,
    108,
    9648,
    lighthouse,
    'A station keeper on a remote coast notices that the last train always carries the same passenger, who never gets off. When the line is due to close, she boards it herself to find out where it goes.',
  ],
  [
    'Nine Miles of Daylight',
    2008,
    7.2,
    94,
    35,
    daylight,
    'Two getaway drivers rob a small-town bank at noon and discover the only road out is closed until sunset. Nine miles, one car, and a sheriff who is in no hurry at all.',
  ],
  [
    'Glasshouse',
    2022,
    7.9,
    117,
    53,
    glasshouse,
    'A botanist is hired to save one plant in a private greenhouse. The owner will not say what it is, the last gardener left in a hurry, and something in there only flowers at night.',
  ],
  [
    'The Quiet Below',
    2015,
    7.4,
    126,
    12,
    below,
    'The last diver of a drowned research station follows a sound no one else can hear.',
  ],
  // Everything TMDB may not know.
  [
    'Untitled Reel Found in a Projection Booth',
    null,
    null,
    null,
    null,
    null,
    null,
  ],
  ['A Map of Small Hours', 2024, 8.1, 131, 18],
  ['Salt and Static', 1998, 6.8, 88, 53],
  ['The Weather Makers', 2025, 7.0, 102, 878],
  ['Harbour Lights Out', 1974, 8.3, 119, 80],
  ['Everyone Sang at Once', 2012, 6.4, 97, 35],
  ['Paper Moons over Ostrava', 1989, 7.7, 110, 18],
  ['The Third Cartographer', 2025, 7.3, 142, 12],
  ['Winter Is a Verb', 2003, 6.9, 85, 10749],
  ['Room for One More Ghost', 2026, 6.6, 99, 27],
  ['Seven Bridges Down', 2026, 7.8, 124, 28],
  ['Tin Orchestra', 2017, 7.1, 91, 16],
  ['The Long Intermission', 1961, 8.4, 137, 18],
  ['Dust on the Meridian', 1955, 7.9, 104, 37],
  ['An Honest Forgery', 2009, 7.5, 112, 80],
  ['Low Tide, High Ceiling', 2021, 6.2, 79, 35],
  ['Between Two Elevators', 2018, 5.8, 84, 10749],
  ['The Clockmaker’s Alibi', 2026, 7.4, 115, 9648],
  ['Night Bus to Anywhere', 1993, 7.2, 96, 53],
  ['All the Unposted Letters', 2014, 7.6, 121, 18],
  ['Signal from Kestrel Ridge', 2023, 7.0, 109, 878],
  // Enough for a list of several pages.
  ...Array.from(
    { length: 60 },
    (_, i): Row => [`Harbour Archive, Reel ${i + 1}`, 1930 + i, 5.5, 58, 99],
  ),
]
const showRows: Row[] = [
  ['Ferry Street', 2021, 8.6, 52, 80],
  ['The Understudies', 2018, 7.9, 28, 35],
  ['Cold Harvest', 2024, 8.2, 47, 9648],
  ['Eleven Doors', 2020, 7.4, 61, 10765],
  ['Kingdom of Moss', 2016, 8.0, 44, 99],
  ['Second Shift', 2025, 7.1, 31, 18],
  ['The Glass Parliament', 2019, 7.7, 58, 10768],
  ['Orbit and Sons', 2023, 7.3, 24, 16],
  ['Mild Peril', 2022, 6.9, 26, 35],
  ['What the River Took', 2017, 8.4, 55, 18],
  ['Last Orders at the Polar Bar', 2026, 7.5, 49, 9648],
  ['Untold, Unsold', null, null, null, null, null, null],
]

const listedFrom = (kind: Kind, rows: Row[]) =>
  rows.map(([title, year, rating, runtime, genre, art, overview], i) => ({
    kind,
    id: i + 1,
    title,
    year,
    rating,
    poster: art === undefined ? drawPoster(i + (kind === 'tv' ? 40 : 0)) : art,
    backdrop: art === undefined ? drawStill(i + (kind === 'tv' ? 40 : 0)) : art,
    runtime,
    genre,
    overview: overview === undefined ? text[kind] : overview,
  }))
const catalogue = {
  film: listedFrom('film', filmRows),
  tv: listedFrom('tv', showRows),
}
type Sample = (typeof catalogue)['film'][number]

const toListed = ({
  kind,
  id,
  title,
  year,
  rating,
  poster,
}: Sample): ListedTitle => ({ kind, id, title, year, rating, poster })

function find(kind: Kind, id: number) {
  const title = catalogue[kind].find((other) => other.id === id)
  if (!title) throw new TmdbError('not_found', `No sample ${kind} ${id}`)
  return title
}

/** Film 5 and show 12 stand for titles TMDB knows almost nothing about. */
const isBare = (title: Sample) => title.overview === null

function common(title: Sample) {
  const bare = isBare(title)
  return {
    id: title.id,
    title: title.title,
    overview: title.overview,
    year: title.year,
    runtime: title.runtime,
    rating: title.rating,
    votes: bare ? 0 : 3120,
    certification: bare ? null : '12',
    genres: title.genre
      ? [{ id: title.genre, name: genres[title.kind][title.genre]() }]
      : [],
    poster: title.poster,
    backdrop: title.backdrop,
    // The video YouTube uses in its own player documentation.
    tagline: bare ? null : 'The last train knows the way.',
    details: {
      originalTitle: title.id % 3 === 0 ? 'Az utolsó vonat' : null,
      language: title.id % 3 === 0 ? 'hu' : 'en',
      countries: bare ? [] : ['SK', 'GB'],
      status: bare ? null : 'Released',
      studios: bare ? [] : [subject('studio', 1), subject('studio', 2)],
      keywords: bare ? [] : [subject('keyword', 1), subject('keyword', 2)],
      links: bare
        ? []
        : [{ name: 'IMDb', url: 'https://www.imdb.com/title/tt0000001' }],
    },
    trailerKey: title.id % 2 && !bare ? 'M7lc1UVf-VE' : null,
    cast: bare ? [] : cast,
    availability: bare
      ? null
      : {
          link: 'https://www.themoviedb.org',
          stream: title.id === 4 ? [] : streaming,
          rent: [{ id: 3, name: 'Kiosk', logo: null }],
          buy: [{ id: 3, name: 'Kiosk', logo: null }],
        },
    similar: catalogue[title.kind]
      .filter((other) => other.id !== title.id)
      .slice(title.id, title.id + 5)
      .map(toListed),
  }
}

const subject = (type: SubjectType, id: number) => ({
  type,
  id,
  name: {
    studio: ['Coastline Pictures', 'Second Ferry Films'],
    network: ['Channel Nine', 'Harbour TV'],
    keyword: ['night train', 'small town'],
  }[type][(id - 1) % 2],
  logo: null,
})

const trilogy = { id: 1, name: 'The Coast Line Trilogy' }
const seasonsOf = (show: Sample) =>
  isBare(show)
    ? []
    : [0, 1, 2, 3].map((number) => ({
        number,
        name: number ? `Season ${number}` : 'Specials',
        episodes: number ? 8 : 2,
        year: (show.year ?? 2020) + number,
        poster: number === 2 ? null : drawPoster(show.id * 5 + number),
      }))

const episodeNames = [
  'A Key Without a Door',
  'The Visitor from the Coast',
  'Low Water',
  'Everything Must Go',
  'The Other Ferry',
  'Names on the Wall',
  'Before the Bell',
  'Home, More or Less',
]

function matches(title: Sample, filters: Filters) {
  const { without, from, to, rating, length, language, services } = filters
  const runtime = title.runtime ?? 0
  const year = title.year ?? 0
  if (!allowsFilters(filters)) return true
  return (
    genresOf(filters).every((genre) => title.genre === genre) &&
    !without?.includes(title.genre ?? 0) &&
    (!from || year >= from) &&
    (!to || (year > 0 && year <= to)) &&
    (!rating || (title.rating ?? 0) >= rating) &&
    (!language || language === 'en') &&
    (!services ||
      (title.id !== 4 &&
        !isBare(title) &&
        streaming.some(({ id }) => services.includes(id)))) &&
    (!length ||
      { short: runtime < 90, medium: true, long: runtime > 120 }[length])
  )
}

const streaming = [
  { id: 1, name: 'Filmhaus', logo: null },
  { id: 2, name: 'Lumen', logo: null },
]

export const samples: Source = {
  async film(id): Promise<Film> {
    const film = find('film', id)
    return {
      ...common(film),
      kind: 'film',
      budget: isBare(film) ? null : 4_200_000,
      revenue: isBare(film) ? null : 31_500_000,
      released: film.year ? `${film.year}-03-08` : null,
      releases: film.year
        ? [{ type: 'cinema', date: `${film.year}-03-21` }]
        : [],
      collection: [1, 4, 9].includes(id) ? trilogy : null,
      directors: isBare(film) ? [] : ['Ines Halvorsen'],
      crew: isBare(film)
        ? []
        : [
            {
              id: 10,
              name: 'Ines Halvorsen',
              role: 'Director, Screenplay',
              photo: person4,
            },
            { id: 11, name: 'Rafael Quint', role: 'Music', photo: null },
          ],
    }
  },

  async show(id): Promise<Show> {
    const show = find('tv', id)
    const running = id % 2 === 1
    return {
      ...common(show),
      kind: 'tv',
      networks: isBare(show) ? [] : [subject('network', 1)],
      endYear: running || !show.year ? null : show.year + 3,
      inProduction: running,
      episodes: isBare(show) ? null : 26,
      lastAired: isBare(show) ? null : { season: 2, number: 8 },
      nextEpisode:
        running && !isBare(show)
          ? { name: 'Low Water', date: '2027-01-08', season: 3, number: 3 }
          : null,
      seasons: seasonsOf(show),
      crew: isBare(show)
        ? []
        : [
            {
              id: 9,
              name: 'Mirela Stan',
              role: 'Created by',
              photo: person2,
            },
          ],
    }
  },

  async season(id, number) {
    const show = find('tv', id)
    const seasons = seasonsOf(show)
    const season = seasons.find((other) => other.number === number)
    if (!season) throw new TmdbError('not_found', 'No such sample season')
    return {
      ...season,
      poster: season.poster ?? show.poster,
      overview: text.tv,
      show: { ...toListed(show), seasons },
      episodes: episodeNames.slice(0, season.episodes).map((name, i) => ({
        id: i + 1,
        number: i + 1,
        name,
        overview:
          i === 6
            ? null
            : 'An old debt comes due, and the harbour master makes an offer that is hard to read and harder to refuse.',
        date: i === 7 ? null : `${season.year}-03-0${i + 1}`,
        runtime: i === 7 ? null : (show.runtime ?? 45) + i,
        rating: i > 5 ? null : 7.4 + i / 10,
        still: i > 5 ? null : drawStill(id * 7 + number * 8 + i),
      })),
    }
  },

  async collection(id) {
    // One of the ideas for a marathon stands for the sample.
    if (id !== trilogy.id && id !== 119) {
      throw new TmdbError('not_found', 'No such series')
    }
    return {
      ...trilogy,
      overview:
        'Three stories along one railway line, told a decade and a half apart.',
      poster: lighthouse,
      films: [9, 4, 1].map((film) => ({
        ...toListed(find('film', film)),
        overview: find('film', film).overview,
      })),
    }
  },

  async runtime(id) {
    return find('film', id).runtime ?? null
  },

  async credits(kind, id) {
    const title = find(kind, id)
    const group = (name: string, roles: string[], from: number) => ({
      name,
      people: roles.map((role, i) => ({ ...cast[(from + i) % 11], role })),
    })
    return {
      ...toListed(title),
      cast: isBare(title) ? [] : cast,
      crew: isBare(title)
        ? []
        : [
            group('Directing', ['Director', 'Script Supervisor'], 9),
            group('Writing', ['Screenplay', 'Story'], 9),
            group('Production', ['Producer', 'Producer', 'Casting'], 2),
            group('Camera', ['Director of Photography', 'Gaffer'], 5),
            group('Sound', ['Original Music Composer', 'Sound Mixer'], 10),
          ],
    }
  },

  async media(kind, id) {
    const title = find(kind, id)
    const bare = isBare(title)
    return {
      ...toListed(title),
      backdrops: bare
        ? []
        : Array.from({ length: 9 }, (_, i) => ({
            image: drawStill(id * 3 + i * 4),
            width: 1920,
            height: 1080,
          })),
      posters: bare
        ? []
        : Array.from({ length: 6 }, (_, i) => ({
            image: drawPoster(id * 3 + i * 5),
            width: 1000,
            height: 1500,
          })),
      videos: bare
        ? []
        : ['Official Trailer', 'Teaser', 'Behind the Scenes on the Coast'].map(
            (name, i) => ({
              key: 'M7lc1UVf-VE',
              name,
              type: ['Trailer', 'Teaser', 'Featurette'][i],
            }),
          ),
    }
  },

  async person(id) {
    const person = cast.find((other) => other.id === id)
    if (!person) throw new TmdbError('not_found', `No sample person ${id}`)
    const known = person.photo !== null
    const acting = [...catalogue.film.slice(0, 14), ...catalogue.tv.slice(0, 4)]
    return {
      id,
      name: person.name,
      biography: known
        ? `${person.name} grew up above a cinema and learned to read from its posters.\n\nAfter ten years on small stages came the first film role, and with it a habit of choosing scripts by their last page. Directing followed later, almost by accident, when a crew was one person short.`
        : null,
      born: known ? '1981-05-14' : null,
      died: null,
      birthplace: known ? 'Košice, Slovakia' : null,
      department: known ? 'Acting' : null,
      photo: person.photo,
      otherNames: known ? [`${person.name} Jr.`] : [],
      links: [],
      photos: [],
      knownFor: known
        ? catalogue.film
            .slice(id - 1, id + 5)
            .filter((film) => film.poster)
            .map((film) => ({ ...toListed(film), role: person.role }))
        : [],
      credits: [
        {
          department: 'Acting',
          titles: acting
            .map((title) => ({ ...toListed(title), role: person.role }))
            .sort((a, b) => (b.year ?? 9999) - (a.year ?? 9999)),
        },
        {
          department: 'Directing',
          titles: catalogue.film
            .slice(20, 22)
            .map((film) => ({ ...toListed(film), role: 'Director' })),
        },
      ],
    }
  },

  async followed(id) {
    const person = cast.find((other) => other.id === id)
    if (!person) return null
    // The first two people make a film together.
    const films = id <= 2 ? [find('film', 16)] : []
    return {
      ...{ name: person.name, photo: person.photo },
      films: films.map((film) => ({ ...toListed(film), date: '2099-02-12' })),
    }
  },

  async titles(kind, filters, _region, page = 1) {
    const { list } = filters
    const order: Record<string, (a: Sample, b: Sample) => number> = {
      'top-rated': (a, b) => (b.rating ?? 0) - (a.rating ?? 0),
      'in-cinemas': (a, b) => (b.year ?? 0) - (a.year ?? 0),
      upcoming: (a, b) => (b.year ?? 0) - (a.year ?? 0),
    }
    const found = catalogue[kind]
      .filter((title) => matches(title, filters))
      .sort(order[list ?? ''] ?? (() => 0))
    return {
      titles: found.slice((page - 1) * PAGE, page * PAGE).map(toListed),
      total: found.length,
      hasMore: found.length > page * PAGE,
    }
  },

  async trending() {
    return [
      catalogue.film[0],
      catalogue.tv[0],
      catalogue.film[2],
      catalogue.film[1],
    ].map((title) => ({ ...toListed(title), overview: title.overview }))
  },

  async services() {
    return streaming
  },

  async regions() {
    return ['CZ', 'DE', 'GB', 'SK', 'US']
  },

  async search({ q = '', type }) {
    const has = (name: string) => name.toLowerCase().includes(q.toLowerCase())
    const wants = (kind: typeof type) => !type || type === kind
    return {
      titles: [...catalogue.film, ...catalogue.tv]
        .filter((title) => has(title.title) && wants(title.kind))
        .map(toListed),
      people: wants('person')
        ? cast
            .filter((person) => has(person.name))
            .map((person) => ({ ...person, role: 'Acting' }))
        : [],
      series:
        wants('series') && has(trilogy.name)
          ? [{ ...trilogy, poster: lighthouse }]
          : [],
      subjects:
        type === 'studio' || type === 'keyword'
          ? [subject(type, 1), subject(type, 2)].filter(({ name }) => has(name))
          : [],
      hasMore: false,
    }
  },

  async subject(type, id) {
    return subject(type, id)
  },

  async people(page) {
    return { people: page === 1 ? cast : [], hasMore: false }
  },

  async reviews(kind, id) {
    return {
      ...toListed(find(kind, id)),
      reviews: isBare(find(kind, id))
        ? []
        : [
            {
              id: 'a',
              author: 'harbourmaster',
              text: 'I missed my own stop because of this one. *Slow*, and all the better for it.',
              date: '2026-02-11',
              url: 'https://www.themoviedb.org',
              rating: 8,
            },
          ],
    }
  },

  async episode(id, season, number) {
    const show = find('tv', id)
    const { episodes, ...rest } = await samples.season(id, season)
    const episode = episodes.find((entry) => entry.number === number)
    if (!episode) throw new TmdbError('not_found', 'No such episode')
    return {
      show: rest.show,
      season: { number: season, name: rest.name, poster: rest.poster },
      number,
      name: episode.name,
      overview: episode.overview,
      date: episode.date,
      runtime: episode.runtime,
      rating: episode.rating,
      votes: 240,
      still: episode.still,
      stills: [],
      guests: cast.slice(2, 5),
      cast: isBare(show) ? [] : cast.slice(0, 4),
      crew: [],
      previous: number > 1 ? number - 1 : null,
      next: number < episodes.length ? number + 1 : null,
    }
  },

  async facts(kind, id) {
    const title = find(kind, id)
    const bare = isBare(title)
    return {
      ...toListed(title),
      runtime: bare ? null : 105,
      genres: title.genre ? [title.genre] : [],
      countries: bare
        ? []
        : [['SK', 'GB'], ['US'], ['JP'], ['FR', 'BR']][id % 4],
      cast: bare ? [] : cast.map((person) => person.id),
      streams:
        bare || id === 4 ? [] : streaming.map(({ id, name }) => ({ id, name })),
      makers: bare ? [] : [{ id: cast[0].id, name: cast[0].name }],
      date: title.year ? `${title.year}-03-21` : null,
      ...(kind === 'tv' && {
        inProduction: id % 2 === 1,
        ...(id % 2 === 1 && {
          date: '2099-01-08',
          nextEpisode: { season: 3, number: 3 },
        }),
        seasons: [
          { number: 1, episodes: 8 },
          { number: 2, episodes: 8 },
        ],
        lastAired: { season: 2, number: 8 },
      }),
    }
  },

  async next(kind, id) {
    return catalogue[kind]
      .filter((other) => other.id !== id)
      .slice(id, id + 8)
      .map(toListed)
  },

  async like(kind, id, changes, services) {
    const title = find(kind, id)
    const { year, runtime } = title
    return {
      title: { ...toListed(title), runtime: runtime ?? null },
      titles: catalogue[kind]
        .filter(
          (other) =>
            other.id !== id &&
            !isBare(other) &&
            (!changes.includes('shorter') ||
              (other.runtime ?? 0) < (runtime ?? 0)) &&
            (!changes.includes('newer') || (other.year ?? 0) > (year ?? 0)) &&
            (!changes.includes('older') || (other.year ?? 0) < (year ?? 0)) &&
            (!changes.includes('mine') ||
              matches(other, { services: services })),
        )
        .map((other) => ({ ...toListed(other), shared: ['night train'] })),
    }
  },

  async riddle() {
    return samples.film(3, 'SK')
  },

  async match({ name, year }) {
    const matches = catalogue.film
      .filter((film) => film.title.toLowerCase().includes(name.toLowerCase()))
      .map(toListed)
    const sure = matches.filter(
      (film) => film.title === name && film.year === year,
    )
    return {
      sure: sure.length === 1 ? sure[0] : null,
      candidates: matches.slice(0, 5),
    }
  },

  async step({ type, id }) {
    const all = cast.map(({ id, name }) => ({ id, name, image: null }))
    if (type === 'film') {
      const { title, year, poster } = find('film', id)
      return {
        step: { type, id, name: title, year, image: poster },
        links: all.map((one) => ({ type: 'person', ...one })),
      }
    }
    const { name } = all.find((one) => one.id === id) ?? {
      name: `Person ${id}`,
    }
    return {
      step: { type, id, name, image: null },
      links: catalogue.film.map(({ id, title, year, poster }) => ({
        ...{ type: 'film', id, name: title, year, image: poster },
      })),
    }
  },

  async evening({ minutes, mood, kind = 'film', services, vetoes = [] }) {
    const pool = catalogue[kind].filter(
      (film) =>
        (film.runtime ?? 999) <= minutes &&
        fitsMood(film.genre ? [film.genre] : [], mood, kind) &&
        !vetoes.includes(film.genre ?? 0) &&
        (services.length === 0 ||
          streaming.some(({ id }) => services.includes(id))),
    )
    return {
      pool: pool.map(toCandidate),
      relax: pool.length > 0 || !mood ? [] : [{ drop: 'mood', total: 20 }],
    }
  },

  async seconds(first, { minutes }) {
    const left = minutes - (find('film', first).runtime ?? 120) - 15
    const films = catalogue.film
      .filter((film) => film.id !== first && (film.runtime ?? 999) <= left)
      .map(toCandidate)
    return films.length > 0
      ? [{ link: { type: 'director', name: 'Ines Halvorsen' }, films }]
      : []
  },
}

const toCandidate = (film: Sample) => ({
  ...toListed(film),
  genres: film.genre ? [film.genre] : [],
  votes: film.id % 3 === 0 ? 900 : 5000,
})
