# Movie Night

[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

Author: **Ákos Kappel**

What are we watching tonight? Movie Night turns the time you have, the streaming services you pay for and the mood you are in into a short list with reasons, and lets everyone on the sofa vote from their own phone. When you agree, the lights go down.

**Status:** early development. The app has a placeholder page; the features below are planned. See the [roadmap](docs/ROADMAP.md).

## Planned features

- **Tonight:** three films that fit your evening, each with its reason and the time it ends.
- **Rooms:** share a link, vote in secret on your own phones, see the match together. No accounts.
- **Double bill:** two films that fit one evening and belong together.
- **Discover:** search and filters that live in the URL, with streaming availability for your country.
- **Library:** watchlist, viewings, ratings and collections kept in your browser, with Letterboxd import.
- **Six degrees:** a daily puzzle that connects two actors through their films.

## Stack

TypeScript, React and TanStack Start on Cloudflare Workers, Durable Objects for the rooms, Dexie (IndexedDB) for the library, Tailwind CSS.

## Documentation

Everything about the project lives in [docs/](docs/README.md).

## Data and credits

Film data and images come from [TMDB](https://www.themoviedb.org). This application uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB. Streaming availability comes from [JustWatch](https://www.justwatch.com).

Movie Night is a non-commercial project. The code is under the [MIT License](LICENSE), which does not cover TMDB data or images.
