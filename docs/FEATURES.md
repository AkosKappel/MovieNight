# Features

What each feature does and when it counts as working. Work items are in [BACKLOG.md](BACKLOG.md).

**Status:** Planned | In progress | Shipped. Everything is **Planned** as of 2026-12-26.

| Feature | Phase | Status | Backlog |
| --- | --- | --- | --- |
| [Film page](#film-page) | 1 | Planned | F-08 |
| [Discover and search](#discover-and-search) | 2 | Planned | S-01 to S-03 |
| [People](#people) | 2 | Planned | S-04 |
| [Tonight](#tonight) | 3 | Planned | T-01 to T-05, T-07 |
| [Double bill](#double-bill) | 3 | Planned | T-06 |
| [Library](#library) | 4 | Planned | L-01 to L-04, L-06 to L-08 |
| [Letterboxd import](#letterboxd-import) | 4 | Planned | L-05 |
| [Rooms](#rooms) | 5 | Planned | R-01 to R-08 |
| [Six degrees](#six-degrees) | 6 | Planned | X-01 |

## Film page

Backdrop, poster, length, genres, age rating for the region, overview, trailer, cast and crew, where to watch, its series and similar films.

- The trailer loads from YouTube only after a click.
- Availability names the country and credits JustWatch. "Not available to stream in Slovakia" is an answer, not an empty box.
- A film with no backdrop, trailer or overview still looks finished.

## Discover and search

Search films and people from any page. Filter by genre, year, length, rating, language and service.

- Filters live in the URL; opening the link shows the same view.
- A minimum number of votes keeps obscure films with one perfect rating off the top.
- Active filters are visible and can be removed one by one.
- When nothing matches, the page suggests which filter to drop.

## People

Portrait, biography and films, grouped by role and sorted by year.

## Tonight

The user gives a start time, the latest end time, their services and a mood. The app answers with three films.

- Each pick fits the time and is on a chosen service in the user's region.
- Each pick states its reason and when it ends: "1 h 48 min, ends at 22:48, on a service you have."
- The three differ from each other: not all from one genre and decade.
- If nothing fits, the app names the condition to relax.
- Choosing a film starts [lights down](DESIGN.md#lights-down).

## Double bill

Two films with a break that fit the evening and belong together. The link is stated: same director, a shared actor or a shared theme. The order puts the longer film first unless the user swaps them.

## Library

Watchlist, viewings with date, rating and note, and collections. Kept in this browser, without an account.

- Survives a restart and works offline for what is already saved.
- Changes in one tab appear in the others.
- Export to a file and import it in another browser without duplicates.
- The app says plainly that clearing browser data deletes the library.

## Letterboxd import

Reads the files of a Letterboxd export and fills the watchlist, viewings and ratings.

- The file is read in the browser; only titles and years are sent, to look films up.
- Doubtful matches are shown for the user to settle, never guessed silently.
- Importing twice adds nothing twice.

## Rooms

One person creates a room and shares a link, code or QR code. Everyone sets their services, time limit and vetoes, then votes on the same films on their own phone.

- No account: a name is enough.
- Votes stay secret. Others see who has finished, not what they chose.
- A match is a film everyone said yes to. All screens go dark together.
- Without a match, the room shows the films that came closest.
- A dropped phone returns to its place.
- The room and everything in it is deleted 24 hours after its creation.

## Six degrees

A daily pair of actors. The player goes from a person to one of their films, to someone in it, and on to the target. The result can be shared without giving the path away.
