# Operations

Nothing is deployed yet.

## Settings

| Name | Where | Purpose |
| --- | --- | --- |
| `TMDB_ACCESS_TOKEN` | `.dev.vars` locally (ignored by Git), Worker secret in production | TMDB API read access token |

Get the token at <https://www.themoviedb.org/settings/api>: register the app as a personal, non-commercial project and copy the "API Read Access Token". Never print or commit its value.

Every secret must also be declared under `env` in `cloudflare.config.ts`, otherwise the Worker never receives it.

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
| Address | `https://movienight.akoskappel.dev` (planned; the zone is already at Cloudflare) |
| Deploys | From GitHub Actions on `main` (planned) |

## CI

`.github/workflows/ci.yml` runs on every push to `main` and every pull request:

| Job | Does |
| --- | --- |
| `check` | Audit of shipped dependencies, Biome, TypeScript, unit tests, production build |
| `e2e` | Playwright with axe on desktop and mobile, against `pnpm build:test` |
| `lighthouse` | Desktop, three runs per page, limits in `lighthouserc.json` |

It needs no secrets.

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
| Durable Object rows | 5 million read, 100,000 written a day |

## Measuring CPU time (F-02)

Measured on Cloudflare on 2026-12-27 with a throwaway Worker, since deleted. It had three pages: `/` (almost empty), `/frame` (film data from the server, body rendered in the browser) and `/film` (an invented film rendered on the server: 20 cast cards, crew, services, 20 similar films). 360 requests to each page after two deployments, one at a time, all answered with 200. CPU time in ms, from `$workers.cpuTimeMs` in Workers Logs, second run (300 per page):

| Page | Median | 90th percentile | 99th percentile | Highest | Over 10 ms |
| --- | --- | --- | --- | --- | --- |
| `/` | 1 | 2 | 12 | 18 | 3 of 300 |
| `/frame` | 1 | 2 | 8 | 10 | 0 of 300 |
| `/film` | 2 | 6 | 17 | 25 | 10 of 300 |

The very first request took 30 ms and still succeeded.

The real pages are heavier than the sample. Run locally side by side (CPU time of the `workerd` process, warm, production build with real TMDB data), they need this many times the CPU of the sample `/film`: film 2.6, Discover 2.5, person 2.7, home 3.5, TV show 4. With the sample's mean of 3.2 ms that suggests a mean of about 8 to 13 ms on Cloudflare. This is an estimate; only the real app on Cloudflare can confirm it.

To read the numbers of a deployed Worker: `pnpm exec cf o11y telemetry query --view events`, filtered by `$metadata.service`.

## Durable Object notes

- Configure the room class with SQLite storage; the free plan has no other kind. Cloudflare documents a newer `exports` setting in place of `migrations`: check the current guide before writing it.
- With a compatibility date of 2026-02-24 or later, `deleteAll()` removes the alarm too.

## Before the first public release

- [ ] TMDB logo and notice, and the JustWatch credit, are visible
- [ ] TMDB terms read again
- [ ] Token only in the secret, not in the browser bundle
- [x] Security headers and content security policy set
- [ ] Rate limits on room creation and search
- [ ] CPU time and error rate checked in Workers Logs
