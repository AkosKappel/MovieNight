# Features

What each feature does and when it counts as working. Work items are in [BACKLOG.md](BACKLOG.md).

**Status:** Planned | In progress | Shipped | Shipped. Shipped means deployed.

| Feature | Phase | Status | Backlog |
| --- | --- | --- | --- |
| [Film page](#film-page) | 1 | Shipped | F-08 |
| [Browse](#browse) | 2 | Shipped | S-02, S-03, S-05, S-08, S-13, S-14, G-01 and G-02 |
| [Search](#search) | 2 | Shipped | S-01 |
| [Command palette](#command-palette) | 2 | Shipped | U-04 |
| [TV shows](#tv-shows) | 2 | Shipped | S-09 |
| [Credits, images and videos](#credits-images-and-videos) | 2 | Shipped | S-10, S-11 |
| [Film series](#film-series) | 2 | Shipped | S-12 |
| [People](#people) | 2 | Shipped | S-04 |
| [Library](#library) | 3 | Shipped | L-01 to L-04, L-06 to L-11, G-03 and G-05 |
| [Letterboxd import](#letterboxd-import) | 3 | Shipped | L-05 |
| [Tonight](#tonight) | 4 | Shipped | T-01 to T-05, T-07, N-01 |
| [Double bill](#double-bill) | 4 | Shipped | T-06 |
| [Rooms](#rooms) | 5 | Shipped | R-01 to R-08 |
| [Six degrees](#six-degrees) | 6 | Shipped | X-01 |
| [Sharing](#sharing) | 6 | Shipped | X-02 |
| [Statistics](#statistics) | 6 | Shipped | L-08 |
| [Installed and offline](#installed-and-offline) | 6 | Shipped | X-04 |
| [Suggestions](#suggestions) | 8 | Shipped | L-10, P-01 |
| [What the library knows](#what-the-library-knows) | 8 | Shipped | P-03 to P-05 |
| [Coming up](#coming-up) | 8 | Shipped | X-03, P-06, G-04 |
| [Guess the film](#guess-the-film) | 8 | Shipped | P-07 |
| [Seasons](#seasons) | 8 | Shipped | P-02 |
| [Like this, but...](#like-this-but) | 9 | Shipped | N-03 |
| [Two at once](#two-at-once) | 9 | Shipped | N-04 |
| [Marathon](#marathon) | 9 | Shipped | N-02 |
| [World map](#world-map) | 9 | Shipped | N-05 |
| [Year in review](#year-in-review) | 9 | Shipped | N-06 |

## Film page

Backdrop, poster, length, genres, age rating for the region, overview, trailer, cast and crew, where to watch, its series and similar films.

- The trailer loads from YouTube only after a click.
- Availability names the country and credits JustWatch. "Not available to stream in Slovakia" is an answer, not an empty box.
- A film with no backdrop, trailer or overview still looks finished.

## Browse

One page for films and one for TV. A list (popular, trending, top rated, in cinemas, upcoming, on air this week) combines with filters for streaming service, genres, years, length, rating, language and country.

- List and filters live in the URL; opening the link shows the same view.
- The list goes on by itself, and coming back from a title returns to the same place. If a page does not arrive, the list says so and offers to try again.
- The heading says what is shown: "Top rated thriller films".
- Several genres find titles that have all of them, and others can be left out.
- Years are a decade with one press, or any first and last year.
- Trending is about this week or today. TMDB cannot narrow it down, so it has no filters.
- A minimum number of votes keeps obscure titles with one perfect rating off the top.
- In cinemas and upcoming use release dates of the visitor's region.
- The country and the visitor's own streaming services are chosen once, on "Where you watch". Title pages mark the services they have.
- When nothing matches, the page offers to drop each active filter.

## Search

Films, shows and people in one search, from any page.

- Results follow the typing; an old answer never replaces a newer one.
- The query is in the URL. The last searches are kept in the browser and can be forgotten.
- The best match stands first, in its colours.

## Command palette

Ctrl K, Cmd K or `/` opens it on any page. It finds pages, settings (theme, language), titles in the library and everything TMDB knows, and works with the keyboard alone.

## TV shows

The film page's layout with what matters for a show: years, status, seasons and the next episode. Each season has a page with its episodes: picture, date, length and description.

## Credits, images and videos

Each film and show has a page with the full cast and the crew by department, and one with all images and videos.

- Images open large and can be paged with the arrow keys.
- Videos load from YouTube only after a click, and their tiles do not contact YouTube either.

## Film series

All films of a series in order of release, reached from any of them.

## People

Portrait, biography, best-known titles, and all films and shows grouped by role and sorted by year.

## Tonight

The user gives a start time, the latest end time, their services and a mood. The app answers with three films.

- Each pick fits the time and is on a chosen service in the user's region.
- Each pick states its reason, when it ends and the service it is on.
- The three differ: one loved by many, one recent, one that few have seen; not all from one genre and time.
- Films already seen are left out, films from the watchlist come first, and "not tonight" hides one for a month.
- If nothing fits, the app names the condition to relax.
- Asked for episodes, it answers with three shows, up to six episodes of each and when the last one ends. The length is that of a usual episode, not of a long finale. Shows being watched stand first, with how many episodes fit.
- Choosing a film starts [lights down](DESIGN.md#lights-down).

## Double bill

Two films with a break that fit the evening and belong together. The link is stated: same director, a shared actor or a shared theme. A timetable gives the start of each film, the break and the end. A film page can start a double bill with its film.

## Library

Watchlist, viewings with date, rating and note, favourite titles, followed people, and collections. Kept in this browser, without an account.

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
- Without a match, the room shows the films that came closest. Two people see only their own choices, because a count would give the other vote away.
- A dropped phone returns to its place.
- When someone left or will not finish, the host can end the vote and start over.
- The room and everything in it is deleted 24 hours after its creation.

## Six degrees

A daily pair of actors. The player goes from a person to one of their films, to someone in it, and on to the target. The page says how many films are enough. The way is kept for the day, and the result can be shared without giving it away.

Sixty pairs in `src/lib/degrees.ts`, each checked to have a way of the stated length. Documentaries and appearances as oneself do not count.

## Sharing

A chosen film, a match, a double bill and the pages of a year can be shared as a picture in the film's colours. The browser draws it.

## Statistics

The library adds up what was seen, by month or year, rating, decade, genre and maker.

## Installed and offline

The app installs from the browser, and the settings offer it where the browser allows. Pages visited before open without a connection, and so do the library's pages once something is in it; any other address then says so and leads to the library.

## Suggestions

Films and shows that follow from the library, on the home page and on a page of their own.

- They start from up to eight titles: favourites and well rated ones first, then seen ones, then the watchlist. Recent ones count more, and what was rated below 6 is no start, unless it is a favourite.
- Each suggestion names the title it comes from. What several titles lead to comes first, and no single title fills the list.
- What is already seen, saved, rated, a favourite or put off is left out.

## What the library knows

Small notes on other pages, only for someone who keeps a library and only from data in their browser.

- **Cast lists** say where the visitor has seen someone before: "Seen in Heat and 1 more".
- **Film series and people** show how many of the films are seen, and a person's page can hide those.
- **The home page** lists what can be streamed from the watchlist on the visitor's services. A title that arrived in the last three weeks is marked as new.

## Coming up

Episodes and releases of titles on the watchlist, of shows being watched and of films by followed people, by month, with the days left. A person's page has the button to follow them. Titles without a date are listed at the end. All dates can be saved as a calendar file.

## Guess the film

One film a day. The picture starts as six squares of colour and gets clearer after each of six tries, with a clue each time: decade, genre, country, director, lead actor. A wrong film says whether the right one is newer or older. The result can be shared without giving the film away.

The films are in `src/lib/guess.ts`, chosen by hand: well known, and with a picture that does not show the title.

## Seasons

At Christmas, New Year, Valentine's Day, Easter and Halloween the home page gets a drawn panel with films for the occasion, and the moon in the logo holds a small sign. The dates are in `src/lib/festival.ts`. The settings switch it off.

## Like this, but...

From any title to others with its themes: shorter, newer, older, lighter, less known or on the visitor's services, in any combination that makes sense. The wishes are in the URL. When nothing fits all of them, the page suggests letting go of one.

## Two at once

Two titles or two people side by side, each in its own colours, with their facts in the same order. Below stand the people who worked on both, or the titles that have both. Work together comes before talk shows and old footage. A title is compared with a title and a person with a person. The pair is in the URL.

## Marathon

A film series with the start and end of every film. The user gives the first day, the hours of each day and the length of the breaks; what does not fit moves to the next day.

- Films can be left out one by one, or all that are already seen.
- The plan can go into a calendar and be shared as a link.

## World map

The countries that the films seen come from, on a map and as a list. Each wears the colours of the film from there that the visitor rated best. The rest are listed too and lead to their best-known films.

## Year in review

What the library says about a year, one thing to a page: titles, hours, the busiest month, genre, director, the best rated, countries, the oldest and the newest. Pages with nothing to say are left out. It turns with buttons and arrow keys, never by itself, and each page can be shared as a picture. In December and January the home page offers it, from five titles on.
