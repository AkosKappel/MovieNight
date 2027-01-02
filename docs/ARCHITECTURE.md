# Architecture

How the app is put together, as of 2026-12-26. Correct this document in the same commit as the code.

## Overview

```mermaid
flowchart LR
  browser["Browser<br>React"] <--> library[("Library<br>IndexedDB, Dexie")]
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
| Lists, filters, search, the Tonight question | URL |
| Film data from the server | Route loaders |
| Library | Dexie |
| Language | Cookie, else the browser's ([DEC-18](DECISIONS.md#dec-18-languages-without-language-addresses)) |
| Appearance (light, dark) | `localStorage`, applied by a script in the page |
| Region, streaming services | Cookies, read by the server ([DEC-15](DECISIONS.md#dec-15-region-and-services-in-cookies)) |
| Room | Its Durable Object; the browser only shows the last snapshot |
| Loaded pages of a list, and where the reader was | Memory, for as long as the tab is open ([DEC-19](DECISIONS.md#dec-19-endless-lists)) |
| Last searches | `localStorage` |
| Open dialogs and the like | React state |

This covers everything, so there is no separate state library.

## Code layout

```text
src/
  routes/        pages and their loaders
  components/    shared interface parts
  lib/           rules and helpers without a server: filters, moods, picker, puzzles, seasons, poster colours, offline
  library/       the library in the browser: database, import and export, statistics, calendar, suggestions, countries, the year
  samples/       drawn artwork for the invented titles, never in production
  server/        server functions, TMDB client, room Durable Object
  server.ts      Worker entry
  paraglide/     compiled messages, generated
messages/        interface texts per language
public/          icons, manifest, service worker, headers of the static files
e2e/             end-to-end tests
```

Rules that decide something (mood rules, picker, double bill, combining preferences, vote result, import matching) are pure functions without React or network access, with unit tests beside them.

## Data flow for a film page

1. The route loader calls a server function with the film ID. The server takes the region from the visitor's settings, otherwise from the country Cloudflare reports, Slovakia if unknown (`src/server/settings.ts`).
2. The server returns the cached answer or asks TMDB once, using `append_to_response`.
3. Zod checks the parts we use, and the server sends the browser our own smaller shape, not TMDB's.
4. The browser adds what the library knows about the film.

The film data is the same for everyone in a region. The page also marks the visitor's own services, so a cache of whole pages would have to leave those out.

## Lists

The route loader answers with the first page, rendered on the server. `EndlessGrid` asks `getMoreTitles`, `searchAll` or `getPeople` for the next one while the end is still some way off, and `VirtualGrid` keeps only the rows near the screen in the document. Pages stay in memory by address, so "back" shows the same list at the same place.

## Library in the browser

Dexie on IndexedDB, in `src/library/`. A key is the kind and TMDB ID, such as `film-603`: films and TV shows have separate ID ranges at TMDB.

| Table | Key | Fields |
| --- | --- | --- |
| `titles` | key | What a card shows, plus runtime, genre IDs, makers, main cast, streaming services with the day they were first seen, next date and episode, seasons, language, countries, `fetchedAt` |
| `entries` | key | `watchlistedAt`, `rating` from 1 to 10, `favouriteAt`, `hiddenUntil` |
| `viewings` | UUID | key, date or none, note |
| `episodes` | key | Episodes seen, by season |
| `collections` | UUID | name, created, keys in the user's order |
| `people` | TMDB ID | Followed people: `followedAt`, name, picture, `films` to come, `fetchedAt`, `locale`. Renewed after 3 days |
| `jobs` | name | An unfinished Letterboxd import |

- `titles` is a copy of TMDB data and may be deleted and fetched again at any time. The other tables belong to the user.
- A title saved from a card starts with what the card shows. `refresh.ts` fetches the rest, ten titles per request, and renews copies after 5 months, after a change of language, and every 3 days for the watchlist and what is still to come. A new country empties the services. A title or person that fails is left alone until the next visit and holds up no other. A copy that cannot be renewed is deleted after 6 months, and one of a title no longer kept at the next visit; the user's own data stays.
- Every write goes through `db.ts`, and its result takes the change back. That is what "Undo" calls.
- The database code loads after the page. `useLibrary()` gives components the whole library and updates in every open tab.

## Offline

`public/sw.js` is written by hand. Pages and data come from the network first and from the cache without a connection, built files (named after their content) from the cache first, images from the cache first up to a limit. Once the visitor has something in the library, `src/lib/offline.ts` has the library's pages stored, once for every build and language. Without a library they are not fetched, because the server has to draw each of them.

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
- Room codes are random and creation and joining are rate limited, as are searching and everything that costs many questions to TMDB. Limits count an IPv6 visitor by the /64 network. A code is the only key to a room, and a room holds nothing worth more than that.
- Each participant gets a random token for reconnecting. It is never sent to the others.
- Names and notes are shown as text, never as HTML.
- The content security policy allows only our own origin, `image.tmdb.org` and `www.youtube-nocookie.com`. Scripts written into the page, such as the poster colours ([DEC-17](DECISIONS.md#dec-17-poster-colours-from-a-script-in-the-page)), carry a nonce that `src/router.tsx` makes for every request. Headers: `src/lib/security-headers.ts` for what the Worker answers, `public/_headers` for static files.
- Trailers load after a click, so YouTube learns nothing before that.

## Risks

| ID | Risk | Plan |
| --- | --- | --- |
| RISK-1 | The free Workers plan allows 10 ms of CPU per request. Cloudflare says server rendering typically needs 10 to 20 ms, and Workers that keep exceeding the limit are stopped. | The real pages go over the limit (F-02), and with many crawlers Cloudflare stopped over a third of the requests. The busiest crawlers are turned away (DEC-25). Ways out if that is not enough: DEC-24. |
| RISK-2 | Our requests exceed TMDB's limit (about 40 per second) or the free plan's 50 outgoing requests per page request | Cache, combine calls, cap double bill and import, respect 429 |
| RISK-3 | TMDB changes its terms or ends access | All TMDB code sits in `src/server/tmdb/`; the user's library holds IDs and their own data and can be exported |
| RISK-4 | Availability data is wrong or old | Show the source and country, link to TMDB's page for the film |
| RISK-5 | Browsers delete stored data | Ask for persistent storage once the library has content, remind about export |

## Testing

| Level | Tool | Covers |
| --- | --- | --- |
| Unit | Vitest | Pure rules, TMDB response parsing, library store with `fake-indexeddb` |
| Room | Vitest on the pure rules, Playwright for the object and its connections | Protocol, secrecy, reconnect, limits |
| End to end | Playwright with axe (`e2e/`) | Every page in light and dark, main journeys on desktop and mobile, rooms with two browsers, the library offline |
| Quality | Lighthouse in CI | The quality bar in [SPEC.md](SPEC.md#quality-bar) |

End-to-end tests run against the production build made with `pnpm build:test`, which always uses the invented titles.

Tests never call TMDB. Fixtures use invented films, so no TMDB data is committed.
