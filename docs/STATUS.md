# Status

*Updated 2026-12-26*

**Phase:** 1, Foundation ([roadmap](ROADMAP.md)). The home page, film page, lights down and credits work locally in the chosen direction, Film colour, with invented films.

## Next step

**F-05** in the [backlog](BACKLOG.md#phase-1-foundation): region and services. Then Discover (phase 2) and Tonight (phase 3), which complete the MVP ([DEC-10](DECISIONS.md#dec-10-mvp-before-the-cpu-measurement)).

Once the token is there, first check the film page, the poster colours and trending with real films (F-04, F-07, F-08).

## Waiting for the owner

| What | Needed for |
| --- | --- |
| TMDB API read access token for this project, put in `.dev.vars` (see [OPERATIONS.md](OPERATIONS.md#settings)) | Live checks of F-04, F-07, F-08 and S-05 |
| GitHub repository `AkosKappel/MovieNight` and the first push | F-03 (CI) |
| Permission to deploy a test page to a public `workers.dev` address, and a Cloudflare login for the `cf` CLI on this machine | F-02 |
| Production secret and domain in Cloudflare | F-09 |

## Done so far

- 2026-12-26: visual direction chosen (F-06); poster colours, film page, app shell, credits, lights down and an interim home page built.
- 2026-12-26: TMDB client for the film page (F-04), prototypes of three visual directions (F-06).
- 2026-12-26: F-02 prepared and measured locally.
- 2026-12-26: F-01, the app with its checks, tests and build.
- 2026-12-26: concept, stack, roadmap and documentation; local Git repository `MovieNight` without a remote.

## Not verified yet

- CPU time of server rendering on Cloudflare (F-02); local results are close to the limit.
- Reading the pixels of a real TMDB poster in the browser (F-07).
- The TMDB client against the real API, and caching of its answers at Cloudflare (F-04).
- The columns of a Letterboxd export (L-05).
