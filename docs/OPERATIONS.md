# Operations

Live at <https://movienight.akoskappel.dev> since 2026-12-27.

## Settings

| Name | Where | Purpose |
| --- | --- | --- |
| `TMDB_ACCESS_TOKEN` | `.dev.vars` locally (ignored by Git), Worker secret in production | TMDB API read access token |

`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are secrets of the GitHub repository, for the deployment from CI. The token comes from Cloudflare's template "Edit Cloudflare Workers". When it expires, create a new one and replace the secret. This machine uses its own login (`pnpm exec cf auth login`).

Get the TMDB token at <https://www.themoviedb.org/settings/api>: register the app as a personal, non-commercial project and copy the "API Read Access Token". Never print or commit its value.

Every secret of the Worker must also be declared under `env` in `cloudflare.config.ts`, otherwise the Worker never receives it.

## Local setup

Node.js 24 and pnpm (version pinned in `package.json`):

```bash
pnpm install
pnpm dev
```

It also runs [without a token](#without-a-tmdb-token). All commands: [README](../README.md#run-it).

### Cloudflare tooling

Checked 2026-12-26. Parts of Cloudflare's guides still describe the older setup.

- `cloudflare.config.ts` configures the Worker. Version 2 of the Vite plugin refuses to start with a `wrangler.jsonc`.
- The `cf` CLI replaces Wrangler. `pnpm exec cf deploy --dry-run` checks a deployment without contacting Cloudflare.
- `create-cloudflare` is retired, so the app was set up by hand from the guides for [Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/) and [TanStack Start](https://tanstack.com/start/latest/docs/framework/react/build-from-scratch).
- Biome skips Markdown, because it would pad every table in the docs.

## Hosting

| | |
| --- | --- |
| Platform | Cloudflare Workers, free plan |
| Address | <https://movienight.akoskappel.dev>, a custom domain set in `cloudflare.config.ts`; the `workers.dev` address is off |
| Deploys | From GitHub Actions, for every push to `main` that passes all checks |

To deploy by hand, only if CI cannot, from a clean commit and with the owner's OK:

```bash
pnpm run deploy --secrets-file .dev.vars
```

It builds first and sends the token as a secret. `pnpm exec cf workers versions` lists earlier versions to go back to.

A visitor over the search limit or the limit for answers that cost many questions to TMDB (120 a minute each, see `cloudflare.config.ts`) gets the error page with status 429. A Letterboxd import and the library's refresh over their limits wait and go on by themselves. The namespaces 1001 to 1005 are this app's; they are shared by the whole account, so another app needs other numbers.

## Monitoring

UptimeRobot and the home server's own status page ask for `/film/550` every five minutes. There is no health endpoint: a small one would answer even while pages fail. A real page needs the Worker, TMDB and the rendering at once.

## Crawlers

`public/robots.txt` welcomes search engines, link previews and UptimeRobot, and turns every other crawler away ([DEC-25](DECISIONS.md#dec-25-crawlers-kept-out)). A custom rule in Cloudflare's firewall for `akoskappel.dev`, with the action Block, stops the others before they reach the Worker, so they cost no CPU time. It is set in the dashboard, not in this repository. Keep both lists the same (`facebookexternalhit` is only in `robots.txt`, because the rule does not match its name). The two networks are hosting companies, Shock Hosting and Leaseweb in Seattle, used by a scraper that poses as Chrome:

```
http.host eq "movienight.akoskappel.dev" and http.request.uri.path ne "/robots.txt" and (ip.src in {191.101.25.0/24 82.26.208.0/24} or ip.src.asnum in {395092 396190} or http.user_agent contains "RiverBot" or ((lower(http.user_agent) contains "bot/" or lower(http.user_agent) contains "crawler" or lower(http.user_agent) contains "spider") and not (http.user_agent contains "Googlebot" or http.user_agent contains "bingbot" or http.user_agent contains "DuckDuckBot" or http.user_agent contains "Applebot" or http.user_agent contains "UptimeRobot" or http.user_agent contains "Twitterbot" or http.user_agent contains "LinkedInBot" or http.user_agent contains "Slackbot" or http.user_agent contains "Discordbot" or http.user_agent contains "TelegramBot")))
```

## CI

`.github/workflows/ci.yml` runs on every push to `main` and every pull request:

| Job | Does |
| --- | --- |
| `check` | Audit of shipped dependencies, Biome, TypeScript, unit tests, production build |
| `e2e` | Playwright with axe on desktop and mobile, against `pnpm build:test` |
| `lighthouse` | Desktop, three runs per page, limits in `lighthouserc.json` |
| `deploy` | On `main` only, after the other three: builds, deploys and asks the live site for a film |

Only `deploy` uses secrets.

Lighthouse measures `scripts/preview-compressed.mjs`, because Cloudflare compresses its answers and `vite preview` does not. The check job builds before it checks types: the build writes the Cloudflare types.

Dependabot (`.github/dependabot.yml`) opens pull requests for new versions once a month and for security fixes at once.

`pnpm build:test` writes to the same folder as `pnpm build`. Build again before deploying by hand (`pnpm run deploy` does).

## Without a TMDB token

`pnpm dev` then shows invented films and TV shows (`src/server/samples.ts`). Film 5 and show 12 have everything missing, for checking gaps. A production build without the token shows the error page.

## Free plan limits

Checked 2026-12-26 ([Workers](https://developers.cloudflare.com/workers/platform/limits/), [Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/)). The daily ones apply to the whole account.

| Limit | Value |
| --- | --- |
| Requests | 100,000 a day |
| CPU time | 10 ms per request |
| Outgoing requests | 50 per request, 6 at the same time |
| Durable Object requests | 100,000 a day; 20 incoming WebSocket messages count as one |
| Durable Object duration | 13,000 GB-s a day; hibernating rooms use none |
| Durable Object rows | 5 million read, 100,000 written a day; a room writes one for each change, two when its alarm moves, and ends after 4,000 changes |

## CPU time on Cloudflare (F-02)

Measured on 2026-12-27 on the free plan with the real app and real TMDB data, on a temporary `workers.dev` address that is deleted again. 250 requests to each page right after a deployment, seven pages at the same time. CPU time per request in ms, from Workers Logs:

| Page | Median | 90th percentile | Over 10 ms | Median, body in the browser | 90th percentile | Over 10 ms |
| --- | --- | --- | --- | --- | --- | --- |
| Film | 14 | 25 | 80% | 6 | 10 | 8% |
| TV show | 16 | 33 | 88% | 7 | 12 | 16% |
| Person | 14 | 29 | 74% | 7 | 11 | 11% |
| Discover films | 17 | 36 | 98% | 7 | 12 | 16% |
| Home | 18 | 34 | 98% | 6 | 9 | 7% |
| Search | 11 | 20 | 50% | 4 | 8 | 3% |
| Tonight | 10 | 21 | 43% | 5 | 9 | 3% |

"Body in the browser" is the same app with `defaultSsr: 'data-only'` in `src/start.ts`. The first requests after a deployment take 25 to 170 ms, or 10 to 60 ms with the body in the browser.

Every request was answered with 200, also those over the limit. Cloudflare documents error 1102 for requests over the limit, so a short test without errors is no promise for constant use. **Watch for it:** `$workers.outcome` = `exceededCpu` in Workers Logs, or visitors who report "Worker exceeded resource limits". The ways out are in [DEC-24](DECISIONS.md#dec-24-server-rendering-and-the-free-plan).

To read the numbers of a deployed Worker: `pnpm exec cf o11y telemetry query --view events`, filtered by `$metadata.service`; the field is `$workers.cpuTimeMs`.

## Durable Object notes

- Configure the room class with SQLite storage; the free plan has no other kind. Cloudflare documents a newer `exports` setting in place of `migrations`: check the current guide before writing it.
- With a compatibility date of 2026-02-24 or later, `deleteAll()` removes the alarm too.

## Checks for the public release

- [x] TMDB logo and notice, and the JustWatch credit, are visible
- [ ] TMDB terms read again (by the owner: the page refuses automated reading)
- [x] Token only in the secret, not in the browser bundle
- [x] Security headers and content security policy set
- [x] Rate limits on room creation and search
- [x] CPU time and error rate checked in Workers Logs
