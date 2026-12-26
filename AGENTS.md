# Movie Night

A web app that answers "what are we watching tonight?", alone or as a group voting from their phones. The workspace rules in `~/projects/AGENTS.md` apply; this file adds what is specific to Movie Night.

## Start here

1. Read [docs/STATUS.md](docs/STATUS.md): where the project stands and what comes next.
2. Open the next item in [docs/BACKLOG.md](docs/BACKLOG.md) and the feature it names in [docs/FEATURES.md](docs/FEATURES.md).
3. Read the other documents when the item needs them; [docs/README.md](docs/README.md) says what each one holds.

## Rules that are easy to break

- **No AI or machine learning features.** TMDB's terms forbid using its data in them. Moods and recommendations are plain rules in code. This includes embeddings and on-device models.
- **Non-commercial:** no ads, payments or affiliate links.
- **TMDB data is cached for 6 months at most,** in the browser too. Everything stored carries the date it was fetched.
- **Credits stay visible:** the TMDB logo and notice, and JustWatch wherever streaming availability is shown.
- **The TMDB token stays on the server.** The browser never calls `api.themoviedb.org`; images load from `image.tmdb.org`.
- **Personal data stays in the browser.** The server sees a room's names, settings and votes, and deletes them when the room expires.

Sources and details: [docs/API.md](docs/API.md#terms).

## Commands

None yet. F-01 creates the app; list its commands here then.

## Keeping the docs current

The docs are tracked in Git. In the same commit as the change:

| What happened | Update |
| --- | --- |
| Finished or started an item | `BACKLOG.md`, with date and a short note |
| Shipped or changed a feature | `FEATURES.md` |
| Found or fixed a bug | `BUGS.md` |
| Made a choice someone may question later | `DECISIONS.md` |
| Changed an endpoint, a room message or TMDB usage | `API.md` |
| Changed structure, storage or a dependency | `ARCHITECTURE.md` |
| Changed settings, hosting or CI | `OPERATIONS.md`, and `~/projects/infra` once deployed |
| Ended a session | `STATUS.md` |

State each fact in one document and link to it from the others.
