# Movie Night

[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

Author: **Ákos Kappel**

A catalogue of films and TV shows that lets the pictures speak: every title fills the page with the colours of its own poster. Look something up, find the next thing to watch, see where it streams in your country, and when an evening needs an answer, let Tonight pick three.

![Home page with three titles, each in the colours of its poster](docs/images/home.webp)

**Live:** <https://movienight.akoskappel.dev>

**Status:** complete. The [roadmap](docs/ROADMAP.md) shows the phases.

## Features

**Browse without end.** Popular, trending, top rated, in cinemas, upcoming and on air, combined with filters for service, genres, years, length, rating, language and country. The view lives in the address, and coming back returns to the same place.

![List of popular films, each card in its poster's colours, with filters above](docs/images/films.webp)

**Everything about a title.** Trailers, cast and crew, images, seasons and episodes, series, reviews, and where to watch it in your country.

![Film page in the colours of the poster](docs/images/film.webp)

**One key to everywhere.** Ctrl K opens films, shows, people, your own library, pages and settings.

![Command palette with search results](docs/images/palette.webp)

**Decide together.** Share a link, vote in secret on your own phones, and see the match at the same moment. No accounts.

![A film, a vote in a room and the film that was chosen, on a phone](docs/images/phone.webp)

And also:

- **Tonight:** three films that fit your evening, services and mood, each with its reason and the time it ends. Or episodes, a double bill with a timetable, or a whole series as a marathon.
- **Library:** watchlist, diary, ratings, favourites, followed people, episodes, collections and statistics, kept in your browser. It imports from Letterboxd and opens without a connection.
- **It gets to know you:** suggestions that say where they come from, familiar faces in cast lists, how much of a series is left, what is coming and what you can now stream.
- **Follow a thread:** "Like this, but shorter", or two titles or people side by side with all they share.
- **Look back:** a world map of the films you have seen, and your year as a story to share.
- **Two daily puzzles:** Six degrees leads from one actor to another through their films, Guess the film starts from nothing but colours.
- **Dressed for the season:** drawn panels with fitting films at Christmas, New Year, Valentine's Day, Easter and Halloween.
- **For everyone:** English, Slovak and Hungarian, light and dark, installable, usable with a keyboard and a screen reader.

The pictures show the invented titles that development and tests use.

## How it works

- **Poster colours** are computed in the browser from a tiny version of the poster, by a script that runs before the app has loaded. Text always reaches the contrast that WCAG AA asks for.
- **Endless lists** hold only the rows near the screen in the page. The first page is rendered on the server, so lists work before the app has loaded and can be read by search engines.
- **Each room is a Durable Object.** It decides the phase and the result, stores only film IDs and names, and deletes itself after a day. Phones get snapshots that never contain the votes of others.
- **The library never leaves the browser.** The server only knows TMDB, so there is no account and nothing to leak.

More in [Architecture](docs/ARCHITECTURE.md) and [Design](docs/DESIGN.md).

## Run it

Needs Node.js 24 and pnpm.

```bash
pnpm install
pnpm dev
```

The app opens on port 3000 with invented titles. For real ones, put a TMDB token into `.dev.vars` ([how](docs/OPERATIONS.md#settings)).

| Command | Does |
| --- | --- |
| `pnpm check:fix` | Format, lint and import order (Biome) |
| `pnpm typecheck` | TypeScript |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm build:test`, then `pnpm test:e2e` | End-to-end and accessibility tests (Playwright, axe) |
| `pnpm build`, then `pnpm preview` | Production build, served locally |

## Stack

TypeScript, React and TanStack Start on Cloudflare Workers, Durable Objects for the rooms, Dexie (IndexedDB) for the library, Tailwind CSS with Base UI for lists and dialogs that open.

## Documentation

[docs/](docs/README.md) holds the specification, design, architecture, decisions and backlog. [AGENTS.md](AGENTS.md) has the working rules of the repository.

## Data and credits

Film data and images come from [TMDB](https://www.themoviedb.org). This application uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB. Streaming availability comes from [JustWatch](https://www.justwatch.com).

Movie Night is a non-commercial project. The code is under the [MIT License](LICENSE), which does not cover TMDB data or images.
