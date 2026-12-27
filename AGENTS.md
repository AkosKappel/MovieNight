# Movie Night

A film and TV catalogue on TMDB data: TanStack Start and React on Cloudflare Workers. Everything needed to work on it is in this repository.

## Starting a task

1. Read [docs/STATUS.md](docs/STATUS.md): the current state and what waits for the owner.
2. For a backlog item, read its row in [docs/BACKLOG.md](docs/BACKLOG.md) and its feature in [docs/FEATURES.md](docs/FEATURES.md).
3. Read what the task touches:
   - look, motion, components, copy: [docs/DESIGN.md](docs/DESIGN.md)
   - data flow, storage, offline, security: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
   - TMDB, server functions, room messages: [docs/API.md](docs/API.md)
   - settings, Cloudflare, CI: [docs/OPERATIONS.md](docs/OPERATIONS.md)
   - undoing or questioning a choice: [docs/DECISIONS.md](docs/DECISIONS.md)

## Finishing a task

A change is finished when all of these hold:

- `pnpm check:fix`, `pnpm typecheck` and `pnpm test` pass, run after the last edit.
- Changed logic has a unit test beside it; a changed journey has one in `e2e/`. Run those with `pnpm build:test`, then `pnpm test:e2e`.
- A visible change was looked at in a browser: light and dark, 390 px and desktop, with a keyboard and with reduced motion. Show the owner screenshots, not localhost links.
- The documents in [Keeping the docs current](#keeping-the-docs-current) are updated in the same commit.

`pnpm build` and `pnpm build:test` write to the same folder, so the last one decides what `pnpm preview` serves.

## Ask the owner first

- **Pushing** to GitHub, and anything that rewrites pushed commits. After a push, wait for CI and report every job.
- **Deploying**, because it is public. A push to `main` deploys once CI passes, so unfinished work stays on a branch.
- **A new dependency.** Prefer the platform, then what is installed. Record an accepted one in `DECISIONS.md`.

## Limits set by others

- **TMDB's terms:** no AI features, no ads or payments, its data kept for at most 6 months, its notice on every page in TMDB's own wording and in English. JustWatch is credited wherever availability is shown.
- **Tests and fixtures use invented titles.** No TMDB data or image is committed, and tests never call TMDB.
- **YouTube is contacted only after a click.**
- **The TMDB token** lives in `.dev.vars` and in a Worker secret. Refer to it by name; its value stays out of output, logs and commits.

## Conventions

- **Text:** every visible word is a message in `messages/<locale>.json`, used as `m.key()`. Add each key to all three languages. Slovak and Hungarian address the reader formally (vy, Ön).
- **State:** the table in [ARCHITECTURE.md](docs/ARCHITECTURE.md#where-state-lives) names the one place for each kind.
- **Rules that decide something** are pure functions in `src/lib`, `src/library` or `src/server/room`, without React or network access.
- **Input** that reaches the server is parsed with Zod.
- **Colours** come from the tokens in `src/styles.css`. Inside `FilmColours` use `film`, `film-ink` and `film-deep`, whose contrast is guaranteed.
- **Motion** goes inside `prefers-reduced-motion: no-preference`, and content stays readable without it.
- **Existing parts** come before new ones: `Select`, `TimeSelect`, `DatePicker`, `SearchField`, `Modal`, `Scroller`, `EndlessGrid`, `MessagePage` in `src/components`. Icons are from `lucide-react`.
- **Comments** say why. A known limit names the limit and the way past it.
- **Generated:** `src/routeTree.gen.ts` is committed as `pnpm dev` or `pnpm build` writes it. `src/paraglide` is ignored by Git.
- **Library documentation** is worth looking up: several dependencies are newer than most examples, and Cloudflare's setup differs from its older guides ([why](docs/OPERATIONS.md#cloudflare-tooling)).

## Writing and commits

- Documentation is brief and describes the current state. Dates are absolute (`2026-12-26`). Use commas, colons or separate sentences instead of em dashes.
- Commit messages are short and imperative, one topic per commit, without AI attribution in commits or pull requests. Hooks and checks always run.

## Keeping the docs current

State each fact in one document and link to it from the others.

| What happened | Update |
| --- | --- |
| Started or finished an item | `BACKLOG.md`, with date and a short note |
| Shipped or changed a feature | `FEATURES.md` |
| Found or fixed a bug worth remembering | `BUGS.md` |
| Made a choice someone may question later | `DECISIONS.md` |
| Changed a shared component, a token or motion | `DESIGN.md` |
| Changed an endpoint, a room message or TMDB usage | `API.md` |
| Changed structure, storage or a dependency | `ARCHITECTURE.md` |
| Changed settings, hosting or CI | `OPERATIONS.md` |
| Ended a session | `STATUS.md` |
