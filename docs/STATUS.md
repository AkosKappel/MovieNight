# Status

*Updated 2027-01-01*

**Phase:** 10, Gaps in the catalogue ([roadmap](ROADMAP.md)). Every planned feature is built and tested locally with real TMDB data, and the owner's notes so far are worked in. The code is on [GitHub](https://github.com/AkosKappel/MovieNight). Live at <https://movienight.akoskappel.dev> on the free plan since 2026-12-27.

## Next step

The owner looks at the live app and picks from the [ideas](BACKLOG.md#ideas). The case study (X-05) is written in the portfolio repository.

## Waiting for the owner

| What | Needed for |
| --- | --- |
| Reading [TMDB's terms](https://www.themoviedb.org/api-terms-of-use) once more; the page refuses automated reading | Release checks |

## Done so far

- 2027-01-01: fixes from an audit: a stuck vote can be ended, limits for rooms and TMDB lookups, one failing title no longer stops the library's refresh ([BUG-011, BUG-012](BUGS.md)), library pages stored only for visitors with a library.
- 2027-01-01: every crawler turned away in `robots.txt` and the firewall, except search engines, link previews and UptimeRobot (DEC-25).
- 2026-12-31: Claude-SearchBot turned away in `robots.txt` as well (DEC-25).
- 2026-12-31: following people, whose new films are part of Coming up; the watchlist narrows down by genre and service. Deployed 2026-12-31.
- 2026-12-30: phase 10: trending lists, several genres and any years in the filters, favourites. Deployed 2026-12-31.
- 2026-12-30: four crawlers that used up the CPU time turned away in `robots.txt` (DEC-25).
- 2026-12-27: review of the whole app ([BUG-004 to BUG-009](BUGS.md)), descriptions for search engines, monitoring, case study.
- 2026-12-26: phase 9: episodes in Tonight, marathons, Like this but, Two at once, world map, year in review.
- 2026-12-26: phase 8: suggestions, known faces, progress, streaming news, Coming up, Guess the film, seasonal panels.
- 2026-12-26: phase 7: navigation, command palette, endless lists, pickers, dialogs, motion, drawn pages for errors, documentation that stands alone.
- 2026-12-26: phases 2 to 6: catalogue, library, Tonight, rooms, six degrees, statistics, sharing, calendar, offline use, security headers, end-to-end tests. Details in the [backlog](BACKLOG.md).
- 2026-12-26: phase 1: concept, visual direction, the app with its checks, the film page.

## Not verified yet

- Whether Cloudflare answers every request again once the crawlers are gone (DEC-25).
- Caching of TMDB's answers at Cloudflare (F-04).
- A title arriving on a streaming service (P-04) between two days; the rule is covered by unit tests.
- A real Letterboxd export (L-05); the import was tested with a file made by hand.
- Rooms on real phones: swiping, scanning the QR code.
