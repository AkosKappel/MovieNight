# Status

*Updated 2026-12-26*

**Phase:** 1, Foundation ([roadmap](ROADMAP.md)). The app runs locally with a placeholder page.

## Next step

**F-06** in the [backlog](BACKLOG.md#phase-1-foundation): the owner picks one of three prototypes. Then build the app shell (F-11) and the film page (F-08) in that direction, with an invented film until the token is there.

The goal is the MVP, with a strong emphasis on UI and UX. The measurement of F-02 comes after it ([DEC-10](DECISIONS.md#dec-10-mvp-before-the-cpu-measurement)).

## Waiting for the owner

| What | Needed for |
| --- | --- |
| TMDB API read access token for this project, put in `.dev.vars` (see [OPERATIONS.md](OPERATIONS.md#settings)) | F-04 (live check), F-08 with real films |
| GitHub repository `AkosKappel/MovieNight` and the first push | F-03 (CI) |
| Permission to deploy a test page to a public `workers.dev` address, and a Cloudflare login for the `cf` CLI on this machine | F-02 |
| Choice of visual direction from the prototypes | F-06 |
| Production secret and domain in Cloudflare | F-09 |

## Done so far

- 2026-12-26: TMDB client for the film page (F-04), prototypes of three visual directions (F-06).
- 2026-12-26: F-02 prepared and measured locally.
- 2026-12-26: F-01, the app with its checks, tests and build.
- 2026-12-26: concept, stack, roadmap and documentation; local Git repository `MovieNight` without a remote.

## Not verified yet

- CPU time of server rendering on Cloudflare (F-02); local results are close to the limit.
- Reading the pixels of a real TMDB poster in the browser (F-07).
- The TMDB client against the real API, and caching of its answers at Cloudflare (F-04).
- The columns of a Letterboxd export (L-05).
