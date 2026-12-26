# Operations

Nothing is deployed yet.

## Settings

| Name | Where | Purpose |
| --- | --- | --- |
| `TMDB_ACCESS_TOKEN` | `.dev.vars` locally (ignored by Git), Worker secret in production | TMDB API read access token |

Get the token at <https://www.themoviedb.org/settings/api>: register the app as a personal, non-commercial project and copy the "API Read Access Token". Never print or commit its value.

## Local setup

Node.js 24 and pnpm (version pinned in `package.json`):

```bash
pnpm install
pnpm dev
```

No token is needed yet. All commands: [AGENTS.md](../AGENTS.md#commands).

The owner works remotely and cannot open localhost links: show results as screenshots.

### Cloudflare tooling

Checked 2026-12-26. Parts of Cloudflare's guides still describe the older setup.

- `cloudflare.config.ts` configures the Worker. Version 2 of the Vite plugin refuses to start with a `wrangler.jsonc`.
- The `cf` CLI replaces Wrangler. `pnpm exec cf deploy --dry-run` checks a deployment without contacting Cloudflare.
- `create-cloudflare` is retired, so the app was set up by hand from the guides for [Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/) and [TanStack Start](https://tanstack.com/start/latest/docs/framework/react/build-from-scratch), with the conventions of `~/projects/BudgetMaster`.
- Biome skips Markdown, because it would pad every table in the docs.

## Hosting

| | |
| --- | --- |
| Platform | Cloudflare Workers, free plan |
| Address | `https://movienight.akoskappel.dev` (planned; the zone is already at Cloudflare) |
| Deploys | From GitHub Actions on `main` (planned) |
| Documentation | Row in `~/projects/infra/apps/README.md` under "Hosted elsewhere", to add with F-09 |

## Free plan limits

Checked 2026-12-26 ([Workers](https://developers.cloudflare.com/workers/platform/limits/), [Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/)). The daily ones apply to the whole account, which also runs `portfolio-assistant`.

| Limit | Value |
| --- | --- |
| Requests | 100,000 a day |
| CPU time | 10 ms per request |
| Outgoing requests | 50 per request, 6 at the same time |
| Durable Object requests | 100,000 a day; 20 incoming WebSocket messages count as one |
| Durable Object duration | 13,000 GB-s a day; hibernating rooms use none |
| Durable Object rows | 5 million read, 100,000 written a day |

## Durable Object notes

- Configure the room class with SQLite storage; the free plan has no other kind. Cloudflare documents a newer `exports` setting in place of `migrations`: check the current guide before writing it.
- With a compatibility date of 2026-02-24 or later, `deleteAll()` removes the alarm too.

## Before the first public release

- [ ] TMDB logo and notice, and the JustWatch credit, are visible
- [ ] TMDB terms read again
- [ ] Token only in the secret, not in the browser bundle
- [ ] Security headers and content security policy set
- [ ] Rate limits on room creation and search
- [ ] CPU time and error rate checked in Workers Logs
- [ ] Infrastructure documentation updated
