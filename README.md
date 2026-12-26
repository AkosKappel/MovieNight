# Movie Night

[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

Author: **Ákos Kappel**

A catalogue of films and TV shows that lets the pictures speak: every title fills the page with the colours of its own poster. Look something up, find the next thing to watch, see where it streams in your country, and when an evening needs an answer, let Tonight pick three.

**Status:** early development. See the [roadmap](docs/ROADMAP.md) for what is built and what is next.

## Features

- **Browse:** popular, top rated, in cinemas, upcoming and on air, combined with filters that live in the URL.
- **Films and TV shows:** trailers, cast and crew, images, seasons and episodes, series, and where to watch.
- **Search and people:** films, shows and people in one search, with biographies and complete credits.

Planned:

- **Library:** watchlist, viewings, ratings and collections kept in your browser, with Letterboxd import.
- **Tonight:** three films that fit your evening, each with its reason and the time it ends.
- **Rooms:** share a link, vote in secret on your own phones, see the match together. No accounts.

## Stack

TypeScript, React and TanStack Start on Cloudflare Workers, Durable Objects for the rooms, Dexie (IndexedDB) for the library, Tailwind CSS.

## Documentation

Everything about the project lives in [docs/](docs/README.md).

## Data and credits

Film data and images come from [TMDB](https://www.themoviedb.org). This application uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB. Streaming availability comes from [JustWatch](https://www.justwatch.com).

Movie Night is a non-commercial project. The code is under the [MIT License](LICENSE), which does not cover TMDB data or images.
