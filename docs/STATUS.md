# Status

*Updated 2026-12-26*

**Phase:** 9, Longer evenings and looking back ([roadmap](ROADMAP.md)). Every planned feature is built and tested locally with real TMDB data, and the owner's notes so far are worked in. The code is on [GitHub](https://github.com/AkosKappel/MovieNight). Nothing is deployed.

## Next step

The owner looks at the app again and picks from the [ideas](BACKLOG.md#ideas). Then F-02 (CPU time on Cloudflare), F-09 (deployment) and the case study (X-05), in this order.

## Waiting for the owner

| What | Needed for |
| --- | --- |
| Permission to deploy a test page to a public `workers.dev` address, and a Cloudflare login for the `cf` CLI on this machine | F-02 |
| Production secret and domain in Cloudflare | F-09 |

## Done so far

- 2026-12-26: phase 9: episodes in Tonight, marathons, Like this but, Two at once, world map, year in review.
- 2026-12-26: phase 8: suggestions, known faces, progress, streaming news, Coming up, Guess the film, seasonal panels.
- 2026-12-26: phase 7: navigation, command palette, endless lists, pickers, dialogs, motion, drawn pages for errors, documentation that stands alone.
- 2026-12-26: phases 2 to 6: catalogue, library, Tonight, rooms, six degrees, statistics, sharing, calendar, offline use, security headers, end-to-end tests. Details in the [backlog](BACKLOG.md).
- 2026-12-26: phase 1: concept, visual direction, the app with its checks, the film page.

## Not verified yet

- CPU time of server rendering on Cloudflare (F-02); local results are close to the limit.
- Caching of TMDB's answers at Cloudflare (F-04).
- A title arriving on a streaming service (P-04) between two days; the rule is covered by unit tests.
- A real Letterboxd export (L-05); the import was tested with a file made by hand.
- Rooms on real phones: swiping, scanning the QR code.
