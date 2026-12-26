# Movie Night

[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

Author: **Ákos Kappel**

A catalogue of films and TV shows that lets the pictures speak: every title fills the page with the colours of its own poster. Look something up, find the next thing to watch, see where it streams in your country, and when an evening needs an answer, let Tonight pick three.

![Home page with three titles, each in the colours of its poster](docs/images/home.webp)

**Status:** complete, not yet deployed. The [roadmap](docs/ROADMAP.md) shows the phases.

## Features

- **Browse:** popular, top rated, in cinemas, upcoming and on air, combined with filters that live in the URL.
- **Films and TV shows:** trailers, cast and crew, images, seasons and episodes, series, and where to watch.
- **Search and people:** films, shows and people in one search, with biographies and complete credits.
- **Tonight:** three films that fit your evening, services and mood, each with its reason and the time it ends. Or a double bill with a timetable.
- **Rooms:** share a link, vote in secret on your own phones, see the match together. No accounts.
- **Library:** watchlist, diary, ratings, episodes, collections and statistics, kept in your browser. It imports from Letterboxd and opens without a connection.
- **Six degrees:** a daily puzzle from one actor to another through their films.
- English, Slovak and Hungarian, light and dark, installable, usable with a keyboard and a screen reader.

![A film, a vote in a room and the film that was chosen, on a phone](docs/images/phone.webp)

The pictures show the invented titles that development and tests use.

## How it works

- **Poster colours** are computed in the browser from a tiny version of the poster, by a script that runs before the app has loaded. Text always reaches the contrast that WCAG AA asks for.
- **Each room is a Durable Object.** It decides the phase and the result, stores only film IDs and names, and deletes itself after a day. Phones get snapshots that never contain the votes of others.
- **The library never leaves the browser.** The server only knows TMDB, so there is no account and nothing to leak.

## Run it

```bash
pnpm install
pnpm dev
```

This works without a TMDB token, with invented titles. [Operations](docs/OPERATIONS.md) explains the token, CI and hosting; all commands are in [AGENTS.md](AGENTS.md#commands).

## Stack

TypeScript, React and TanStack Start on Cloudflare Workers, Durable Objects for the rooms, Dexie (IndexedDB) for the library, Tailwind CSS. Tested with Vitest, Playwright and axe.

## Documentation

Everything about the project lives in [docs/](docs/README.md).

## Data and credits

Film data and images come from [TMDB](https://www.themoviedb.org). This application uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB. Streaming availability comes from [JustWatch](https://www.justwatch.com).

Movie Night is a non-commercial project. The code is under the [MIT License](LICENSE), which does not cover TMDB data or images.
