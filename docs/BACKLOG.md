# Backlog

*Updated 2026-12-31*

| Priority | Meaning | Status | Meaning |
| --- | --- | --- | --- |
| 🔴 P1 | Needed to finish the phase | ⬜ To do | Not started |
| 🟠 P2 | Should be in the phase | 🚧 In progress | Being worked on |
| 🔵 P3 | Nice to have | ⛔ Blocked | Waits for something, named in the notes |
| | | ✅ Done | Finished, with the date |
| | | 💡 Idea | Not decided |

IDs are permanent. When an item is done, set the status and add the date with a short note: what was done, what was decided and why. The next step is always named in [STATUS.md](STATUS.md).

## Phase 1: Foundation

| ID | Task | Priority | Status | Notes |
| --- | --- | --- | --- | --- |
| F-00 | Repository and documentation | 🔴 P1 | ✅ Done | 2026-12-26. Local repository, docs tracked in Git (DEC-08). |
| F-01 | Create the app | 🔴 P1 | ✅ Done | 2026-12-26. TanStack Start on the Cloudflare Vite plugin, strict TypeScript, Tailwind CSS 4, Biome, Vitest, pnpm, with a placeholder page. Set up by hand because `create-cloudflare` is retired; see [OPERATIONS.md](OPERATIONS.md#cloudflare-tooling). |
| F-02 | Measure server rendering CPU time on Workers | 🔴 P1 | ✅ Done | 2026-12-27. The real pages take 10 to 18 ms at the median, over the free plan's 10 ms; with the body rendered in the browser 4 to 7 ms: [results](OPERATIONS.md#cpu-time-on-cloudflare-f-02). Accepted for now (DEC-24). |
| F-03 | CI | 🔴 P1 | ✅ Done | GitHub Actions: check, typecheck, unit tests, build, end-to-end tests with axe. Needs the GitHub repository (owner). 2026-12-26: `.github/workflows/ci.yml` written. 2026-12-26: runs on GitHub. The first run found text that moved when the font arrived, a policy violation by Zod and a type check that needed a build first; all fixed. |
| F-04 | TMDB client on the server | 🔴 P1 | 🚧 In progress | Bearer token from a secret, Zod for the responses we use, caching, 429 handling, typed errors. Unit tests on small invented fixtures. See [API.md](API.md#tmdb-endpoints). 2026-12-26: client and film request written and tested with an invented film. Left: check against the real API and that Cloudflare caches the answers, which need the token and a deployment. 2026-12-26: works with the real API. Left: that Cloudflare caches the answers, which needs a deployment. |
| F-05 | Region and services settings | 🟠 P2 | ✅ Done | Region guessed from the request's country (Cloudflare provides it), changeable. Saved in the browser. 2026-12-26. "Where you watch" page, kept in cookies ([DEC-15](DECISIONS.md#dec-15-region-and-services-in-cookies)). |
| F-06 | Choose the visual direction | 🔴 P1 | ✅ Done | Two or three throwaway prototypes of the film page; the owner picks. Record tokens in [DESIGN.md](DESIGN.md). 2026-12-26: three clickable prototypes (Film colour, Velvet, Marquee) shown to the owner, each with Tonight, a film page and lights down. The owner chose Film colour ([DEC-11](DECISIONS.md#dec-11-film-colour)). |
| F-07 | Colours from the poster | 🟠 P2 | ✅ Done | First check that `image.tmdb.org` sends CORS headers. If not, fall back to a fixed palette before considering an image proxy. Contrast must hold for any poster. 2026-12-26: the image server sends CORS headers, seen on a missing image; confirm with a real poster. 2026-12-26: colours are read in the browser and always pass 4.5:1 (unit test). Remaining: confirm with real posters. 2026-12-26: confirmed with real posters. |
| F-08 | Film page | 🔴 P1 | ✅ Done | Details, trailer on click, cast and crew, availability with JustWatch credit, collection, similar films. Loading, empty and error states. 2026-12-26: the page is built and checked with invented films, one of them with everything missing. 2026-12-26: its series is linked. Remaining: check with real films. 2026-12-26: checked with real films. |
| F-09 | Production deployment | 🔴 P1 | ✅ Done | 2026-12-27. Live at <https://movienight.akoskappel.dev>, with a limit on searches. Pushes to `main` that pass CI are deployed: [OPERATIONS.md](OPERATIONS.md#hosting). |
| F-10 | Credits page and footer notice | 🔴 P1 | ✅ Done | Must be live with the first public deployment that shows TMDB data. 2026-12-26. |
| F-11 | App shell | 🔴 P1 | ✅ Done | Header, navigation, footer, 404 and error pages, skip link, light and dark theme if the direction calls for both. 2026-12-26. 2026-12-26: navigation to Films, TV and Search added. |
| F-12 | Security headers and content security policy | 🔴 P1 | ✅ Done | Nonce for the scripts in the page. 2026-12-26. Set in src/lib/security-headers.ts and public/_headers. |
| F-13 | Settings page | 🟠 P2 | ✅ Done | Language, theme, country and services in one place. 2026-12-26. Language and appearance added to the page for country and services. |
| F-14 | Interface languages | 🔴 P1 | ✅ Done | English, Slovak and Hungarian, with TMDB's titles and descriptions in the same language and English where a translation is missing. Was idea I-02. 2026-12-26. Paraglide, language from a cookie or the browser ([DEC-18](DECISIONS.md#dec-18-languages-without-language-addresses)). |

## Phase 2: Catalogue

Titles are films and TV shows.

| ID | Task | Priority | Status | Notes |
| --- | --- | --- | --- | --- |
| S-01 | Search | 🔴 P1 | ✅ Done | Films, shows and people while typing, debounced, stale answers dropped, `/` shortcut, full keyboard use. 2026-12-26. Searches TMDB for films, shows and people in one request. |
| S-02 | Filters in the URL | 🔴 P1 | ✅ Done | Genre, decade, length, rating with a minimum vote count, language. Typed search parameters; invalid ones are ignored. 2026-12-26. |
| S-03 | Title grid with "Load more" | 🔴 P1 | ✅ Done | Fixed poster ratio, focus moves to the first new title, length and scroll position kept on return. 2026-12-26. The number of loaded pages is in the URL, at most 10. |
| S-04 | People pages | 🔴 P1 | ✅ Done | Portrait, biography, films and shows by role and year. 2026-12-26. |
| S-05 | Home page | 🔴 P1 | ✅ Done | Leads into the catalogue: trending, in cinemas, on TV, top rated, genres. 2026-12-26: interim page with three trending films. 2026-12-26: the full page replaced it. |
| S-06 | Poster moves into the title page | 🟠 P2 | ✅ Done | From every list, not only the home page. View transition, off with reduced motion. 2026-12-26. The clicked poster gets the transition's name; only page changes are animated. |
| S-07 | Metadata, sitemap and canonical links | 🟠 P2 | ✅ Done | Title and description per page; filtered views are not indexed. 2026-12-26. Canonical address, preview tags, structured data and a sitemap with the most sought titles. Lists narrowed by further filters are not indexed. 2026-12-27: a description on every page. |
| S-08 | Lists | 🔴 P1 | ✅ Done | Films: popular, top rated, in cinemas, upcoming. TV: popular, top rated, on air this week ([DEC-14](DECISIONS.md#dec-14-lists-are-filtered-views)). 2026-12-26. |
| S-09 | TV show, season and episode pages | 🔴 P1 | ✅ Done | Show page like the film page, plus seasons. Episodes are listed on the season page. 2026-12-26. |
| S-10 | Full cast and crew | 🔴 P1 | ✅ Done | Own page per title, crew by department. 2026-12-26. |
| S-11 | Image gallery and all videos | 🔴 P1 | ✅ Done | Own page per title. Images open large; YouTube is contacted only after a click. 2026-12-26. |
| S-12 | Film series pages | 🔴 P1 | ✅ Done | All films of a series in order. 2026-12-26. |
| S-13 | Genre pages | 🔴 P1 | ✅ Done | The browse page with a genre chosen, linked from the home page and every title. 2026-12-26. |
| S-14 | Filter by streaming service | 🔴 P1 | ✅ Done | Needs the region and services of F-05. 2026-12-26. One service or all of the visitor's own. Not offered for in cinemas and upcoming. |
| S-15 | Check the catalogue with real data | 🔴 P1 | ✅ Done | Built and tested with invented titles only. Needs the TMDB token. Check every list, filter, season page (`append_to_response=season/N` is not in the reference), search, long names and missing data. 2026-12-26. Every page works, seasons included. Changed after seeing real data: rankings need more votes, Slovak cinema lists use Czech dates ([DEC-16](DECISIONS.md#dec-16-czech-release-dates-for-slovakia)), soaps left out of TV lists, long galleries start folded. |
| S-16 | Poster colours sooner on the first visit | 🔴 P1 | ✅ Done | 2026-12-26. A small script in the page reads them before the app has loaded ([DEC-17](DECISIONS.md#dec-17-poster-colours-from-a-script-in-the-page)). |
| S-17 | More about a title | 🔴 P1 | ✅ Done | Everything TMDB knows and people look for: tagline, original title, status, release dates in the visitor's country, budget and revenue, studios, networks, countries, languages, themes, links to IMDb and official sites. 2026-12-26. Section Details on every title page. |
| S-18 | Pages for studios, networks and themes | 🟠 P2 | ✅ Done | The browse page narrowed to one of them. Was idea I-08. 2026-12-26. Filters `studio`, `network` and `keyword` on the browse page. |
| S-19 | Popular people | 🟠 P2 | ✅ Done | Page of its own, and a row on the home page. 2026-12-26. |
| S-20 | Episode pages | 🟠 P2 | ✅ Done | Description, guest cast, crew and pictures of one episode. 2026-12-26. |
| S-21 | More about a person | 🟠 P2 | ✅ Done | Photographs, other names, age, links. 2026-12-26. |
| S-22 | Fuller home page | 🟠 P2 | ✅ Done | Popular on the visitor's services, coming soon, popular people. 2026-12-26. |
| S-23 | Fuller search | 🟠 P2 | ✅ Done | Film series, studios and themes too, one kind at a time, more than the first 20 results. 2026-12-26. |
| S-24 | Sort order and country filter | 🟠 P2 | ✅ Done | Popularity, rating, newest, oldest. Country of origin. 2026-12-26. |
| S-25 | Reviews | 🔵 P3 | ✅ Done | Reviews written at TMDB, folded, with their author and a link. 2026-12-26. Page of its own, in English only. |

## Phase 3: Library

| ID | Task | Priority | Status | Notes |
| --- | --- | --- | --- | --- |
| L-01 | Database and store | 🔴 P1 | ✅ Done | Dexie schema from [ARCHITECTURE.md](ARCHITECTURE.md#library-in-the-browser), tests with `fake-indexeddb`. 2026-12-26. |
| L-02 | Watchlist, viewings and ratings | 🔴 P1 | ✅ Done | A film can be watched more than once. Undo instead of confirmation. 2026-12-26. |
| L-03 | Collections | 🟠 P2 | ✅ Done | Create, rename, delete; order with buttons. 2026-12-26. |
| L-04 | Export and import as a file | 🔴 P1 | ✅ Done | Versioned JSON, validated; import merges and says what it did. 2026-12-26. |
| L-05 | Letterboxd import | 🔴 P1 | ✅ Done | Check the real export format first. Match by title and year, let the user settle doubtful matches, stay within TMDB's rate limit, resume after a reload. 2026-12-26. The export's columns are not documented, so they are read by their headings; checked with a file made after the known format, not with a real export. |
| L-06 | Refresh stored film data | 🔴 P1 | ✅ Done | Keeps to the 6 month limit (DEC-07). 2026-12-26. Also renews upcoming films and running shows every week. |
| L-07 | Tonight uses the library | 🔴 P1 | ✅ Done | Skips watched films; option to pick only from the watchlist. 2026-12-26. |
| L-08 | Viewing statistics | 🔵 P3 | ✅ Done | Per month, genre, decade and person. 2026-12-26. |
| L-09 | Episode tracking | 🟠 P2 | ✅ Done | Mark episodes and seasons as watched, continue with the next one. Was idea I-07. 2026-12-26. |
| L-10 | Suggestions from the library | 🟠 P2 | ✅ Done | "Because you liked" on the home page, from TMDB's recommendations. 2026-12-26. "Because you liked" on the home page, after the latest title rated 8 or more. |
| L-11 | Watchlist button on every card | 🔴 P1 | ✅ Done | Saves without opening the page; cards show what is saved and seen. 2026-12-26. |

## Phase 4: Tonight

| ID | Task | Priority | Status | Notes |
| --- | --- | --- | --- | --- |
| T-01 | Mood rules | 🔴 P1 | ✅ Done | Six to eight moods as genre, keyword and length rules in one typed file. Check each by reading its first 40 results. 2026-12-26. Eight moods in `src/lib/moods.ts`. |
| T-02 | Picker | 🔴 P1 | ✅ Done | Pure function: candidates in, three different picks with reasons out. A seed makes it repeatable. Unit tests. 2026-12-26. `src/lib/picker.ts`, in the browser, because only the browser knows what was seen. |
| T-03 | Tonight page | 🔴 P1 | ✅ Done | Start and end time, services, mood. "Ends at 22:48" in the user's time zone, past midnight included. 2026-12-26. |
| T-04 | No good match | 🔴 P1 | ✅ Done | Name the condition that excludes the most films and offer to relax it. 2026-12-26. |
| T-05 | Lights down | 🔴 P1 | ✅ Done | The app's signature moment, see [DESIGN.md](DESIGN.md#lights-down). 2026-12-26: works from the film page. Remaining: from Tonight. 2026-12-26. |
| T-06 | Double bill | 🟠 P2 | ✅ Done | Two films and a break within the time, joined by a person, director or keyword. At most 50 TMDB calls per request (free plan). 2026-12-26. Six TMDB requests at most for a second film. |
| T-07 | Reroll one pick | 🟠 P2 | ✅ Done | Replace a single film, never repeat one already shown. 2026-12-26. |

## Phase 5: Rooms

| ID | Task | Priority | Status | Notes |
| --- | --- | --- | --- | --- |
| R-01 | Room Durable Object | 🔴 P1 | ✅ Done | SQLite storage, hibernating WebSockets, expiry by alarm. Protocol in [API.md](API.md#room-protocol). 2026-12-26. |
| R-02 | Create and join | 🔴 P1 | ✅ Done | Link, code and QR code. 2026-12-26. |
| R-03 | Combine everyone's services, time and vetoes | 🔴 P1 | ✅ Done | Pure function with unit tests. 2026-12-26. |
| R-04 | Secret voting | 🔴 P1 | ✅ Done | Others see that you voted, never what. The server must not send it. 2026-12-26. |
| R-05 | Match on every screen | 🔴 P1 | ✅ Done | Lights down together. Without a match, show the closest films. 2026-12-26. |
| R-06 | Reconnect | 🔴 P1 | ✅ Done | A locked phone comes back to the same seat and state. 2026-12-26. |
| R-07 | Limits against abuse | 🔴 P1 | ✅ Done | People, films, message size and rate, room creation, code guessing. 2026-12-26. Rate limit bindings for creating and entering. |
| R-08 | End-to-end test with several browsers | 🔴 P1 | ✅ Done | Two contexts reach a match; one drops and returns. 2026-12-26. e2e/room.spec.ts |

## Phase 6: Extras and launch

| ID | Task | Priority | Status | Notes |
| --- | --- | --- | --- | --- |
| X-01 | Six degrees puzzle | 🟠 P2 | ✅ Done | The player builds the path; the server only checks each step, so no path search is needed. Pairs chosen by hand. 2026-12-26. Sixty pairs with a known shortest way. |
| X-02 | Share images | 🟠 P2 | ✅ Done | Film, double bill and match. Check the CPU limit first. 2026-12-26. Drawn in the browser, so no server CPU time. |
| X-03 | Release calendar | 🔵 P3 | ✅ Done | Watchlist release dates for the user's region as an `.ics` file. 2026-12-26. |
| X-04 | Installable app with an offline library | 🔵 P3 | ✅ Done | 2026-12-26. Hand-written service worker; the library and visited pages open without a connection. |
| X-05 | README screenshots and case study | 🔴 P1 | ✅ Done | Lead with the problem. 2026-12-26: README with invented titles. 2026-12-27: the project page in the owner's portfolio. |
| X-06 | Final accessibility and performance pass | 🔴 P1 | ✅ Done | Against the quality bar in [SPEC.md](SPEC.md#quality-bar). 2026-12-26. Axe on every page in light and dark, keyboard, layout shift below 0.05. Lighthouse follows with the first CI run. |
| X-07 | End-to-end tests | 🔴 P1 | ✅ Done | Playwright with axe against a build with invented titles; tests never call TMDB. 2026-12-26. e2e/, on desktop and mobile. |

## Phase 7: Owner's review

Notes from the first look at the finished app.

| ID | Task | Priority | Status | Notes |
| --- | --- | --- | --- | --- |
| U-01 | Header, footer and navigation | 🔴 P1 | ✅ Done | 2026-12-26. Header on every page with a bar at the bottom on phones, footer with the main links. The invisible box of the large name lay over the last links of the footer and caught their clicks; it no longer does. |
| U-02 | Dropdowns, inputs, pickers and dialogs | 🔴 P1 | ✅ Done | 2026-12-26. One look for all of them, see [DESIGN.md](DESIGN.md#components). Base UI for lists ([DEC-20](DECISIONS.md#dec-20-base-ui-tanstack-virtual-and-lucide)). |
| U-03 | Endless lists | 🔴 P1 | ✅ Done | 2026-12-26. Films, TV, search and people. Only visible rows are in the document ([DEC-19](DECISIONS.md#dec-19-endless-lists)). |
| U-04 | Search page and command palette | 🔴 P1 | ✅ Done | 2026-12-26. Best match, last searches, Ctrl K. |
| U-05 | Loading, empty and error states | 🔴 P1 | ✅ Done | 2026-12-26. Skeletons, a line at the top while a page loads, and drawn pages for 404, error, offline and a closed room. |
| U-06 | Motion | 🟠 P2 | ✅ Done | 2026-12-26. Scroll-bound motion, portraits travel to the person's page. The trailer picture is no longer uncovered while scrolling. |
| U-07 | Rows that go off the screen | 🟠 P2 | ✅ Done | 2026-12-26. Arrows and dragging with a mouse. |
| U-08 | Nothing jumps after "Seen" | 🟠 P2 | ✅ Done | 2026-12-26. Rating and diary unfold in a row of their own below the poster. |
| U-09 | Logo and icons | 🟠 P2 | ✅ Done | 2026-12-26. A moon between the perforations of a film. Lucide icons. |
| U-10 | Documentation that stands alone | 🟠 P2 | ✅ Done | 2026-12-26. README with pictures of the main features, AGENTS.md without references to other folders. |

## Phase 8: Personal and seasonal

The owner's ideas after the second look, with five from the list below.

| ID | Task | Priority | Status | Notes |
| --- | --- | --- | --- | --- |
| P-01 | Suggestions from the whole library | 🔴 P1 | ✅ Done | 2026-12-26. From what was seen, rated and saved: "Because you liked" or "Because you watched" and "You might also like" on the home page, and a page For you. Each says which title it comes from ([DEC-21](DECISIONS.md#dec-21-suggestions-joined-in-the-browser)). |
| P-02 | Seasonal look | 🟠 P2 | ✅ Done | 2026-12-26. Christmas, New Year, Valentine's Day, Easter and Halloween: a drawn panel with fitting films on the home page and a sign in the logo's moon. Can be switched off in the settings. |
| P-03 | Where do I know them from? | 🟠 P2 | ✅ Done | Was idea I-09. 2026-12-26. Under everyone in a cast list whom the visitor has seen before. |
| P-04 | Now on your services | 🟠 P2 | ✅ Done | Was idea I-10. 2026-12-26. Row on the home page with what can be streamed from the watchlist, new arrivals first for three weeks. Noticed when the library renews its titles, every three days. |
| P-05 | Seen 9 of 12 | 🟠 P2 | ✅ Done | Was idea I-11. 2026-12-26. On film series and people, with a filter for what is missing. Films only: talk shows would spoil the count. |
| P-06 | Coming up | 🟠 P2 | ✅ Done | Was idea I-12. 2026-12-26. Episodes and releases by month, with the calendar file. |
| P-07 | Guess the film | 🟠 P2 | ✅ Done | Was idea I-14. 2026-12-26. Six tries, a clearer picture and a clue after each. 78 films chosen by hand; none of their pictures shows the title. |

## Phase 9: Longer evenings and looking back

Six ideas the owner chose from the list below.

| ID | Task | Priority | Status | Notes |
| --- | --- | --- | --- | --- |
| N-01 | TV in Tonight | 🟠 P2 | ✅ Done | Was idea I-01. 2026-12-26. Tonight can be asked for episodes: three shows, how many episodes fit and when the last one ends, and the shows being watched first. |
| N-02 | Marathon planner | 🟠 P2 | ✅ Done | Was idea I-04. 2026-12-26. Any film series over an evening or several days, with breaks, for the calendar. |
| N-03 | Like this, but... | 🟠 P2 | ✅ Done | Was idea I-13. 2026-12-26. Ranked by the rare themes two titles share ([DEC-22](DECISIONS.md#dec-22-similar-by-rare-themes)). |
| N-04 | Two at once | 🟠 P2 | ✅ Done | Was idea I-18. 2026-12-26. Two titles or two people, their facts and everyone or everything they have in common. |
| N-05 | World map | 🟠 P2 | ✅ Done | Was idea I-17. 2026-12-26. Each country in the colours of its film the visitor liked best ([DEC-23](DECISIONS.md#dec-23-the-world-map)). |
| N-06 | Year in review | 🟠 P2 | ✅ Done | Was idea I-15. 2026-12-26. Up to nine pages, each shared as a picture. Offered on the home page in December and January. |

## Phase 10: Gaps in the catalogue

What a comparison with other catalogues found missing.

| ID | Task | Priority | Status | Notes |
| --- | --- | --- | --- | --- |
| G-01 | Trending list | 🟠 P2 | ✅ Done | 2026-12-30. A list of its own for films and shows, for this week or today, linked from the home page. |
| G-02 | Several genres, genres left out, any years | 🟠 P2 | ✅ Done | 2026-12-30. The years replace the decade filter and offer the decades as shortcuts ([DEC-26](DECISIONS.md#dec-26-genres-and-years-in-the-filters)). |
| G-03 | Favourites | 🟠 P2 | ✅ Done | 2026-12-30. A heart on titles, a page in the library, a start for suggestions, part of saved copies. |
| G-04 | Follow people | 🟠 P2 | ✅ Done | 2026-12-31. Their new films are part of Coming up ([DEC-27](DECISIONS.md#dec-27-following-people)). |
| G-05 | Watchlist filters | 🟠 P2 | ✅ Done | 2026-12-31. By genre and by the visitor's services, beside films or TV. |

## Ideas

Undecided. The first ones fit the app best.

| ID | Status | Idea | Notes |
| --- | --- | --- | --- |
| I-03 | 💡 Idea | Room shown on a TV | A large read-only view of the room for the shared screen. |
| I-05 | 💡 Idea | Browse by poster colour | Depends on F-07 and needs stored colours, which count as cached TMDB data. |
| I-16 | 💡 Idea | Move the library by QR code | From one device to another through a room that lives for a minute, encrypted between the two browsers. No account. |
