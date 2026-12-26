# Status

*Updated 2026-12-26*

**Phase:** 2, Catalogue ([roadmap](ROADMAP.md)). Every catalogue page works locally with real TMDB data, with the visitor's country and streaming services.

## Next step

S-06 (poster moves into the title page from every list) and S-07 (metadata, sitemap) in the [backlog](BACKLOG.md#phase-2-catalogue). They complete the features of the MVP. After that: CI (F-03), the CPU measurement (F-02) and the deployment (F-09).

## Waiting for the owner

| What | Needed for |
| --- | --- |
| GitHub repository `AkosKappel/MovieNight` and the first push | F-03 (CI) |
| Permission to deploy a test page to a public `workers.dev` address, and a Cloudflare login for the `cf` CLI on this machine | F-02 |
| Production secret and domain in Cloudflare | F-09 |

## Done so far

- 2026-12-26: poster colours appear before the app has loaded (S-16).
- 2026-12-26: country and streaming services with a filter (F-05, S-14); everything checked with real data (S-15, F-07, F-08).
- 2026-12-26: the catalogue for films and TV (S-01 to S-05, S-08 to S-13).
- 2026-12-26: visual direction chosen (F-06); poster colours, film page, app shell, credits, lights down and an interim home page built.
- 2026-12-26: TMDB client for the film page (F-04), prototypes of three visual directions (F-06).
- 2026-12-26: F-02 prepared and measured locally.
- 2026-12-26: F-01, the app with its checks, tests and build.
- 2026-12-26: concept, stack, roadmap and documentation; local Git repository `MovieNight` without a remote.

## Not verified yet

- CPU time of server rendering on Cloudflare (F-02); local results are close to the limit.
- Caching of TMDB's answers at Cloudflare (F-04).
- The columns of a Letterboxd export (L-05).
