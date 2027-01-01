# API

## Terms

Checked 2026-12-26 against the [TMDB API terms](https://www.themoviedb.org/api-terms-of-use). Read them again before launch.

| Rule | What it means here |
| --- | --- |
| No use in connection with machine learning or AI applications | No AI features of any kind |
| No commercial use without an agreement | No ads, payments or affiliate links |
| No caching beyond 6 months | Applies to the server cache and to the library in the browser |
| Attribution | TMDB logo, less prominent than ours and unaltered, plus the notice below |
| JustWatch must be credited for availability | Shown wherever providers are shown |

Notice: "This application uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB."

Logos: <https://www.themoviedb.org/about/logos-attribution>

## TMDB basics

- Base address `https://api.themoviedb.org/3`, header `Authorization: Bearer <token>`.
- Limit: roughly 40 requests per second, subject to change. On a `429`, wait and retry once, then show an error.
- `append_to_response` adds further answers about the same film or person to one request, separated by commas.
- Images: `https://image.tmdb.org/t/p/<size><file_path>`. Take the sizes from `/configuration`.
- When `append_to_response` includes images, `language` filters them; `include_image_language` widens the choice.
- Docs index for agents: <https://developer.themoviedb.org/llms.txt>. Adding `.md` to a docs address gives Markdown.

## TMDB endpoints

Cache times are starting points.

| Endpoint | For | Cache |
| --- | --- | --- |
| `/movie/{id}` with `credits,videos,release_dates,watch/providers,recommendations` | Film page | 1 day |
| `/tv/{id}` with the same, but `aggregate_credits` and `content_ratings` | TV show page | 1 day |
| `/tv/{id}` with `season/{number}` | Season page: show and episodes in one request. Not in the reference, works on 2026-12-26 | 1 day |
| `/movie/{id}` with `credits`, `/tv/{id}` with `aggregate_credits` | Full cast and crew | 1 day |
| `/movie/{id}` and `/tv/{id}` with `images,videos` | Images and videos | 1 day |
| `/tv/{id}/season/{n}/episode/{n}` with `credits,images` | Episode page | 1 day |
| `/movie/{id}/reviews`, `/tv/{id}/reviews` | Reviews, always in English | 1 day |
| `/collection/{id}` | Film series | 7 days |
| `/company/{id}`, `/network/{id}`, `/keyword/{id}` | Name and logo of a studio, network or theme | 7 days |
| `/person/popular` | People | 1 day |
| `/person/{id}` with `combined_credits` | People | 7 days |
| `/person/{id}` | with `movie_credits`: name, picture and coming films of followed people | 1 day |
| `/search/multi` and the single searches | Search, Letterboxd import | 1 hour |
| `/discover/movie`, `/discover/tv` | Browse, home; Tonight, double bill, Like this but | 6 hours |
| `/trending/all/week` | Home | 6 hours |
| `/trending/{movie,tv}/{week,day}` | Trending lists | 6 hours |
| `/watch/providers/movie`, `/watch/providers/tv`, `/watch/providers/regions` | Service and region choice | 7 days |

Genre names and image sizes are fixed in `src/lib/browse.ts` and `src/lib/image.ts`.

Parameters of `/discover/movie` we use or plan to use, all confirmed in the reference:

| Parameter | Use |
| --- | --- |
| `with_runtime.gte`, `with_runtime.lte` | Fits the evening |
| `watch_region`, `with_watch_providers`, `with_watch_monetization_types` | On the user's services. Providers need `watch_region` |
| `with_genres`, `without_genres`, `with_keywords`, `without_keywords` | Filters, moods, vetoes |
| `with_people`, `with_crew`, `with_cast` | Double bill |
| `vote_count.gte`, `vote_average.gte` | Leaves out films with a handful of votes |
| `primary_release_date.gte`, `primary_release_date.lte`, `with_original_language` | Filters |
| `certification_country`, `certification.lte` | Age limit |
| `sort_by`, `page` | Order, more results |

TMDB stops counting results at 20,001.

For lists such as providers, a comma means AND and a pipe (`|`) means OR. "On any of my services" needs the pipe.

## Our server functions

Built, in `src/server/titles.functions.ts`. All read-only except `saveSettings`. The region comes from the visitor's settings or the request.

| Function | Input | Returns |
| --- | --- | --- |
| `getHome` | | Everything on the home page |
| `getTitles` | kind, filters | First page of title cards, the total, services to filter by |
| `getMoreTitles` | kind, filters, page | A further page of the same list, up to TMDB's limit of 500 |
| `searchAll` | text, type, page | Titles, people, film series, studios or themes |
| `getPeople` | page | Popular people |
| `getFilm`, `getShow` | ID | Page data and the region it is for |
| `getSeason` | show ID, season number | Season with its episodes |
| `getCollection`, `getPerson` | ID | Page data |
| `getCredits`, `getMedia`, `getReviews` | kind, ID | Page data |
| `getEpisode` | show ID, season, number | Page data |
| `getNext` | up to 8 titles | TMDB's recommendations for each |
| `getRiddle` | film ID | Picture and clues for Guess the film |
| `getFacts` | up to 10 titles | What the library stores of them, null for one TMDB no longer has, `failed` for one that failed |
| `getFollowed` | up to 10 people | Name, picture and films to come, null for one TMDB no longer has, `failed` for one that failed |
| `getEvening` | films or shows, minutes, mood, whether any service will do | Films to choose from, or which condition to give up |
| `getSeconds` | the same, first film | Films that share a director, actor or theme with it and fit in after it |
| `getLike` | kind, ID, wishes | Titles that share its themes, with the themes |
| `getComparison` | one or two titles or people | Their facts, and whom or what they share |
| `getMarathon` | film series ID | Its films with their length |
| `getMarathonIdeas` | | Film series to choose from |
| `getPicks` | up to 3 films | Length, services and picture |
| `getStep` | person or film | Its name and picture, and the films or people it leads to |
| `createRoom` | none | Code of a new room |
| `getRoom` | code | Services to choose from, or nothing if there is no such room |
| `matchFilms` | up to 10 names with years | The film it surely is, and films to choose from (Letterboxd import). `null` over 60 calls a minute: ask again later |
| `getSettings` | | Region and services, and all there are to choose from |
| `saveSettings` | region, services | Sets the cookies |

Errors have a code (`not_found`, `rate_limited`, `upstream`, `invalid`); the interface owns the wording.

## Room protocol

JSON over one WebSocket per phone, validated with Zod (`src/lib/room.ts`). Address: `/rooms/{code}/socket`. The rules are pure functions in `src/server/room/rules.ts`; `src/server/room/room.ts` is the Durable Object around them.

Phases: `lobby` → `voting` → `result`. The host can go back to `lobby` for another round.

| From the phone | Contents | Allowed |
| --- | --- | --- |
| `join` | name, token | Always first |
| `preferences` | services, latest end, vetoed genres | `lobby` |
| `start` | none | `lobby`, host, at least two people |
| `vote` | film ID, yes or no | `voting`; can be changed until finished |
| `finish` | none | `voting`, with a vote for every film |
| `again` | none | `voting` and `result`, host |
| `leave` | none | Always; gives up the seat |

The room answers every change with a snapshot for each phone: phase, people with their progress, the combined wishes, film IDs, this person's own votes and the result. Snapshots are small and make reconnecting the same as joining. `ping` gets `pong` without waking the room.

- The token is made by the phone and is the key to its seat. It is never sent to anyone else.
- The room keeps film IDs only. Each phone loads the titles in its own language.
- Others' votes are never sent. The result has the films everyone said yes to, or the closest films with their number of yes votes.
- In a room of two, "one yes" gives the other vote away. Without a match, two people therefore only see their own choices.
- The host is the first person to join who is still there.
- Someone gone for over 2 minutes no longer blocks the result, and at least two people must have finished.
- Films from earlier rounds are not offered again while there are others.
- The connection is closed for good with 4004 (no such room), 4009 (full) or 4029 (too many messages).

Limits: 8 people, 12 films, names up to 24 characters, messages up to 1 KB and 60 in 10 seconds, 24 hours of life or 4,000 stored changes (about 20 rounds of eight people), one seat for each connection. For one address (an IPv6 /64 network) and minute: 10 new rooms, 120 visits to a room or connections.
