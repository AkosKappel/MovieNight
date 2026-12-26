# Architecture

Planned structure as of 2026-12-26. Built so far: the catalogue pages (`src/routes/`, `src/components/`), lists and filters (`src/lib/browse.ts`), poster colours (`src/lib/palette.ts`, `src/lib/poster-colours.ts`), server functions (`src/server/titles.functions.ts`), the TMDB client (`src/server/tmdb/`) and the choice between TMDB and invented titles (`src/server/source.ts`). Correct this document as the code takes shape.

## Overview

```mermaid
flowchart LR
  browser["Browser<br>React, TanStack Query"] <--> library[("Library<br>IndexedDB, Dexie")]
  browser -->|server functions| worker["Cloudflare Worker<br>TanStack Start"]
  worker --> cache[("Cache")]
  worker -->|token| tmdb["TMDB API"]
  browser -->|images| images["image.tmdb.org"]
  browser <-->|WebSocket| room["Room<br>Durable Object, SQLite"]
  worker --> room
```

One Worker serves the app, the server functions and the room class. The entry file is `src/server.ts`: it sets the language of the request and passes it on to TanStack Start.

## Where state lives

| State | Place |
| --- | --- |
| Lists, filters, search, number of loaded pages, the Tonight question | URL |
| Film data from the server | Route loaders; TanStack Query once a view needs more than its loader |
| Library | Dexie |
| Language | Cookie, else the browser's ([DEC-18](DECISIONS.md#dec-18-languages-without-language-addresses)) |
| Appearance (light, dark) | `localStorage`, applied by a script in the page |
| Region, streaming services | Cookies, read by the server ([DEC-15](DECISIONS.md#dec-15-region-and-services-in-cookies)) |
| Room | Its Durable Object; the browser only shows the last snapshot |
| Open dialogs and the like | React state |

This covers everything, so there is no separate state library.

## Code layout

```text
src/
  routes/        pages and their loaders
  components/    shared interface parts
  lib/           small shared helpers: lists and filters, formats, image sizes, poster colours
  samples/       drawn artwork for the invented titles, development only
  features/      tonight, rooms, library, import: logic with its own components
  server/        TMDB client, caching, room Durable Object
  server.ts      Worker entry
  paraglide/     compiled messages, generated
messages/        interface texts per language
```

Rules that decide something (mood rules, picker, double bill, combining preferences, vote result, import matching) are pure functions without React or network access, with unit tests beside them.

## Data flow for a film page

1. The route loader calls a server function with the film ID. The server takes the region from the visitor's settings, otherwise from the country Cloudflare reports, Slovakia if unknown (`src/server/settings.ts`).
2. The server returns the cached answer or asks TMDB once, using `append_to_response`.
3. Zod checks the parts we use, and the server sends the browser our own smaller shape, not TMDB's.
4. The browser adds what the library knows about the film.

The film data is the same for everyone in a region. The page also marks the visitor's own services, so a cache of whole pages would have to leave those out.

## Library in the browser

Dexie on IndexedDB, in `src/library/`. A key is the kind and TMDB ID, such as `film-603`: films and TV shows have separate ID ranges at TMDB.

| Table | Key | Fields |
| --- | --- | --- |
| `titles` | key | What a card shows, plus runtime, genre IDs, makers, next date, seasons, language, `fetchedAt` |
| `entries` | key | `watchlistedAt`, `rating` from 1 to 10, `hiddenUntil` |
| `viewings` | UUID | key, date or none, note |
| `episodes` | key | Episodes seen, by season |
| `collections` | UUID | name, created, keys in the user's order |
| `jobs` | name | An unfinished Letterboxd import |

- `titles` is a copy of TMDB data and may be deleted and fetched again at any time. The other tables belong to the user.
- A title saved from a card starts with what the card shows. `refresh.ts` fetches the rest, ten titles per request, and renews copies after 5 months, after a change of language, and weekly for what is still to come. A copy that cannot be renewed is deleted after 6 months; the user's own data stays.
- Every write goes through `db.ts`, and its result takes the change back. That is what "Undo" calls.
- The database code loads after the page. `useLibrary()` gives components the whole library and updates in every open tab.

## Rooms

One Durable Object per room, addressed by the room code. It runs one event at a time, so votes cannot race each other.

- WebSockets use the hibernation API: an idle room costs no duration.
- Its rules are pure functions (`src/server/room/rules.ts`), tested without the Workers runtime.
- Everything a room needs is in its SQLite storage, because memory is lost when it hibernates.
- An alarm set at creation deletes the whole storage 24 hours later.
- The server decides the phase and the result. Clients send intentions and draw snapshots.

Messages: [API.md](API.md#room-protocol).

## Security and privacy

- The TMDB token is a Worker secret. Server functions accept only known parameters and are no open proxy to TMDB.
- All input is validated on the server with Zod: IDs, filters, names, room messages.
- Room codes are random and creation and joining are rate limited. A code is the only key to a room, and a room holds nothing worth more than that.
- Each participant gets a random token for reconnecting. It is never sent to the others.
- Names and notes are shown as text, never as HTML.
- The content security policy allows only our own origin, `image.tmdb.org` and `www.youtube-nocookie.com`. The script written into the page ([DEC-17](DECISIONS.md#dec-17-poster-colours-from-a-script-in-the-page)) needs a nonce or hash there.
- Trailers load after a click, so YouTube learns nothing before that.

## Risks

| ID | Risk | Plan |
| --- | --- | --- |
| RISK-1 | The free Workers plan allows 10 ms of CPU per request. Cloudflare says server rendering typically needs 10 to 20 ms, and Workers that keep exceeding the limit are stopped. | Measure first (F-02). If it does not fit, in this order: render only the head and page frame on the server and the rest in the browser; cache rendered pages; ask the owner about the paid plan. |
| RISK-2 | Our requests exceed TMDB's limit (about 40 per second) or the free plan's 50 outgoing requests per page request | Cache, combine calls, cap double bill and import, respect 429 |
| RISK-3 | TMDB changes its terms or ends access | All TMDB code sits in `src/server/tmdb/`; the user's library holds IDs and their own data and can be exported |
| RISK-4 | Availability data is wrong or old | Show the source and country, link to TMDB's page for the film |
| RISK-5 | Browsers delete stored data | Ask for persistent storage once the library has content, remind about export |

## Testing

| Level | Tool | Covers |
| --- | --- | --- |
| Unit | Vitest | Pure rules, TMDB response parsing, library store with `fake-indexeddb` |
| Room | Vitest on the pure rules, Playwright for the object and its connections | Protocol, secrecy, reconnect, limits |
| End to end | Playwright with axe | Main journeys on desktop and mobile, rooms with two browsers |

Tests never call TMDB. Fixtures use invented films, so no TMDB data is committed.
