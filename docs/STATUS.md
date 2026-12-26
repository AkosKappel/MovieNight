# Status

*Updated 2026-12-26*

**Phase:** 1, Foundation ([roadmap](ROADMAP.md)). The app runs locally with a placeholder page.

## Next step

**F-02** in the [backlog](BACKLOG.md#phase-1-foundation): measure whether server rendering fits the 10 ms CPU limit of the free Workers plan. The result can change the hosting or rendering choice (RISK-1 in [ARCHITECTURE.md](ARCHITECTURE.md#risks)), so do it before building pages.

F-02 needs no TMDB token: use a hard-coded film page as heavy as the real one.

## Waiting for the owner

| What | Needed for |
| --- | --- |
| TMDB API read access token for this project, put in `.dev.vars` (see [OPERATIONS.md](OPERATIONS.md#settings)) | F-04 |
| GitHub repository `AkosKappel/MovieNight` and the first push | F-03 (CI) |
| Permission to deploy a test page to a public `workers.dev` address | F-02 |
| Choice of visual direction from the prototypes | F-06 |
| Production secret and domain in Cloudflare | F-09 |

## Done so far

- 2026-12-26: F-01, the app with its checks, tests and build.
- 2026-12-26: concept, stack, roadmap and documentation; local Git repository `MovieNight` without a remote.

## Not verified yet

- CPU time of server rendering on Workers (F-02).
- Whether TMDB images allow reading pixels in the browser (CORS), needed for poster colours (F-07).
- The columns of a Letterboxd export (L-05).
