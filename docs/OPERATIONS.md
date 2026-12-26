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

It needs no secrets. It has not run yet, because the repository has no remote.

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

The local branch `measure-ssr-cpu` holds a throwaway Worker, `movienight-cpu-test`, with three pages: `/` (almost empty), `/frame` (film data from the server, body rendered in the browser) and `/film` (everything rendered on the server: 20 cast cards, crew, services, 20 similar films). It is never merged.

Local results of 2026-12-26: CPU time of the whole `workerd` process running the production build, in ms per request. They compare the pages with each other; they do not predict Cloudflare's numbers.

| Page | First request after a start | Requests 2 to 21 | After 300 requests |
| --- | --- | --- | --- |
| `/` | 66 to 83 | 6 | 2.6 |
| `/frame` | 73 to 79 | 7 | 3.5 |
| `/film` | 143 to 186 | 16 to 20 | 8 to 11 |

Full rendering is therefore close to the 10 ms limit even when warm, and the real page also has to parse and validate TMDB's answer. Cloudflare tolerates occasional overruns, not constant ones.

To measure on Cloudflare, after the owner agrees:

1. `git switch measure-ssr-cpu`, then `pnpm exec cf auth login --device` (the owner confirms the login in a browser).
2. `pnpm run deploy`, which prints the `workers.dev` address.
3. `node scripts/send-requests.mjs https://<address>` sends 60 requests to each page and counts the answers. Repeat after a pause and after a new deployment for more cold starts.
4. Read `$workers.cpuTimeMs` and `$workers.outcome` per page in Workers Logs. `/film` and `/frame` also log `requestInIsolate`; 1 means a cold start.
5. Record the outcome in [DECISIONS.md](DECISIONS.md), then `pnpm exec cf workers delete movienight-cpu-test` and delete the branch.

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
