# Decisions

Newest last. A changed decision keeps its entry and points to the one that replaces it.

"Proposed to the owner" means the owner saw it in the plan of 2026-12-26 and started the project without objecting. Raise it again if it turns out to matter.

## DEC-01: Name

2026-12-26, owner. The app is called **Movie Night**, the folder and GitHub repository `MovieNight`. Where only lowercase works (package, Worker, address) it is `movienight`. Other apps use the name, among them "Movie Night: Film & TV Picker" in the App Store. That is acceptable for a non-commercial portfolio project.

## DEC-02: A deciding tool, not a catalogue

**Replaced by [DEC-13](#dec-13-a-film-and-tv-catalogue-with-tonight-as-one-feature).**

2026-12-26, proposed to the owner. The app is built around choosing a film for tonight, alone or together. A general TMDB browser is a common portfolio project; this has a clear problem and gives a reason for realtime features.

## DEC-03: No AI features

2026-12-26, required by TMDB's terms ([API.md](API.md#terms)). Moods are hand-written rules, which also makes every pick explainable.

## DEC-04: TanStack Start and React

2026-12-26, proposed to the owner. The owner knows both well, and typed search parameters suit an app whose filters live in the URL. Angular was considered and kept for a later app.

## DEC-05: Cloudflare Workers with Durable Objects

2026-12-26, proposed to the owner. A room needs one place that orders its events, which is what a Durable Object is. The Worker hides the TMDB token and puts no load on the home server. The free plan includes SQLite-backed Durable Objects.

Depends on RISK-1 in [ARCHITECTURE.md](ARCHITECTURE.md#risks). Alternative: the home server with a Node WebSocket server, like the owner's other self-hosted apps.

## DEC-06: No accounts, library in the browser

2026-12-26, proposed to the owner. Dexie on IndexedDB, with export and import. No personal data to protect on a server and no sign-up before the first use. The cost: no sync between devices, and clearing the browser deletes the library.

## DEC-07: User data refers to films by ID

2026-12-26. TMDB allows caching for 6 months, a library lives for years. The user's own data holds film IDs; film details are a copy with a date that can be refreshed or dropped.

## DEC-08: Documentation tracked in Git

2026-12-26, owner asked for everything to be tracked in `docs/`. The backlog is therefore public once the repository is, unlike in most sibling projects. Keep private information out of it.

## DEC-09: No state library

2026-12-26, proposed to the owner. URL, TanStack Query and Dexie cover the state, so Zustand from the first draft was dropped.

## DEC-10: MVP before the CPU measurement

**The scope of the MVP changed with [DEC-13](#dec-13-a-film-and-tv-catalogue-with-tonight-as-one-feature); the postponed measurement stands.**

2026-12-26, owner. The test deployment of F-02 waits until the MVP is finished, and the MVP puts a strong emphasis on how the app looks and feels. MVP is read as phases 1 to 3: film page, Discover and Tonight (proposed to the owner).

RISK-1 therefore stays open while pages are built. Film data comes from route loaders, so a page can move its rendering to the browser with one route option (`ssr: 'data-only'`) if the limit turns out to be a problem.

## DEC-11: Film colour

2026-12-26, owner chose it from three prototypes (the others: Velvet, Marquee). The app is neutral and each film floods its area with the colours of its poster. Details in [DESIGN.md](DESIGN.md#direction-film-colour).

The colours are read in the browser from the smallest poster, so nothing derived from TMDB images is stored. The cost: a film is grey for a moment on the first visit.

## DEC-12: Invented films without a token

2026-12-26. In development without `TMDB_ACCESS_TOKEN`, the server functions answer with invented films and drawn artwork. This lets the interface be built and shown without a token or TMDB data. The production build leaves them out.

## DEC-13: A film and TV catalogue, with Tonight as one feature

2026-12-26, owner. The app is a general catalogue of films and TV shows built on TMDB: lists, search, filters, genre and series pages, full credits, galleries, videos, seasons and episodes. "What are we watching tonight?" becomes one feature inside it, not the reason the app exists.

What follows from it (proposed to the owner):

- The MVP is phases 1 and 2: Foundation and Catalogue.
- The library moves ahead of Tonight. A watchlist belongs to a catalogue, and Tonight can then use it.
- Films and TV shows are equal everywhere, so data that refers to a title holds its kind as well as its ID.
- Still out of scope: public reviews, accounts and cloud sync ([SPEC.md](SPEC.md#out-of-scope)).

## DEC-14: Lists are filtered views

2026-12-26. TMDB documents its lists (popular, top rated, now playing, upcoming, on the air) as presets of its discover endpoint. The app therefore has one browse page each for films and TV, where a list and the filters combine: top rated Korean dramas are one address. A genre page is the browse page with a genre chosen.

**The next paragraph is replaced by [DEC-19](#dec-19-endless-lists).** "Load more" is a page count in the address, so returning to a list or sharing it restores the same length. The limit is 10 pages (200 titles), one TMDB request each; past that, filters are the better tool.

## DEC-15: Region and services in cookies

2026-12-26. The chosen country and streaming services are kept in two cookies instead of the browser database planned before. The server needs them to render the right lists and availability at once; from the database, every page would first appear for the wrong country. They hold no personal data and last a year.

The service filter itself is in the address like every other filter, so a shared link shows the same services to everyone, in the visitor's own country.

## DEC-16: Czech release dates for Slovakia

2026-12-26. TMDB has few Slovak release dates: 5 films in cinemas on this day, against 73 for Czechia, with the biggest films missing. Both countries mostly show the same films at the same time, so Slovak visitors get the lists by Czech dates. Streaming availability stays Slovak. Other small countries can have the same gap; they are added when someone notices.

## DEC-17: Poster colours from a script in the page

2026-12-26. The colours used to wait for the whole app script, so a first visit began grey. Now about 5 KB of script inside each page reads them as soon as the HTML is there, and the app goes on with the same results. The script is the source of our own functions (`src/lib/poster-colours.ts`), so there is one implementation; those functions must not use anything from outside themselves, which a unit test checks.

Measured on the production build served locally without compression, on the in cinemas list and a show page, from the first byte to the last coloured title:

| | Before | After |
| --- | --- | --- |
| Desktop | 2.2 to 2.6 s | 1.4 to 1.7 s |
| Phone, simulated (4 times slower processor, 1.6 Mbit/s) | 9.5 to 12 s | 4.9 to 6.6 s |

Tried without a measurable gain, so left out: an early connection to the image server, high priority for the samples, no fade from grey.

## DEC-18: Languages without language addresses

2026-12-26. The interface speaks English, Slovak and Hungarian through Paraglide, as in the owner's other apps. The language comes from a cookie, then from the browser, then English. Addresses carry no language: a shared link opens in the reader's own language. The price is that search engines index only the English pages; language prefixes can be added later if that matters.

TMDB is asked in the same language. Missing descriptions, and titles in a script the reader may not know, come from English, which costs a second request only where a gap exists.

## DEC-19: Endless lists

2026-12-26, owner. Lists load the next page by themselves instead of with a "Load more" button. The two reasons against it are answered: the footer stays reachable, because after ten pages a button takes over, and "back" returns to the same place, because loaded pages and row heights stay in memory. The number of pages is no longer in the address, so a shared link opens at the top of the list.

Long lists would fill the page with thousands of elements, so only the rows near the screen exist in the document.

## DEC-20: Base UI, TanStack Virtual and Lucide

2026-12-26. Three dependencies came with the owner's request for better lists, pickers and icons:

- **Base UI** for the dropdowns and the command palette. A list that can be filtered, typed into and read by screen readers takes far more code than it seems. It has no styles of its own. Dialogs and menus use the browser's `<dialog>` and popovers.
- **TanStack Virtual** for lists that keep only the visible rows. It fits a window that scrolls and restores its place.
- **Lucide** for icons. Only the ones used are shipped.

## DEC-21: Suggestions joined in the browser

2026-12-26. The server only fetches TMDB's recommendations for up to eight titles; the browser chooses the titles, joins the answers and leaves out what is known. So ratings, notes and dates stay on the device: the server sees eight IDs and nothing about why. The rules are plain arithmetic in `src/library/suggest.ts`, which also keeps to TMDB's terms on AI, and every suggestion can say where it comes from.

## DEC-22: Similar by rare themes

2026-12-26. "Like this, but..." ranks by TMDB's keywords. A theme that thousands of titles have says little, one that a hundred have says much, so rare themes weigh more; genre, year and length only break ties. TMDB's own recommendations cannot be narrowed to shorter, newer or lighter, its discover endpoint can. The rules are plain arithmetic in `src/server/tmdb/like.ts`.

## DEC-23: The world map

2026-12-26. The shapes come from [Natural Earth](https://www.naturalearthdata.com/), which is in the public domain, simplified to one file of about 15 KB compressed that loads with the page. A map library or a tile service would cost far more and contact another company. TMDB still names countries that no longer exist: a film from Czechoslovakia lights up both Czechia and Slovakia.

## DEC-24: Server rendering and the free plan

2026-12-27, owner. The app goes live on the free plan as it is, rendering on the server. Most requests go over the 10 ms of CPU the plan names ([results](OPERATIONS.md#cpu-time-on-cloudflare-f-02)), but Cloudflare answered every one of them. If it starts to stop requests, there are two ways out:

- **Paid plan**, from 5 USD a month for the whole account: 30 seconds of CPU per request, nothing changes in the app. The better one, because pages arrive complete, for people and for search engines.
- **Page bodies rendered in the browser**, free: 4 to 7 ms at the median. The page frame comes first and the content once the scripts run; without JavaScript there is no content. Some requests still go over the limit.

Caching finished pages is no quick third way: a page holds a one-time security nonce and depends on the visitor's language.

## DEC-25: Crawlers kept out

2026-12-30, owner. Cloudflare did start to stop requests (DEC-24): on 2026-12-29 it refused 12,817 of about 34,000. ClaudeBot, ElevenlabsCrawler, MJ12bot and RiverBot sent over 80% of the traffic and got over 99% of the errors, so `public/robots.txt` turns them away. Search engines stay welcome. A crawler that ignores the file needs a [firewall rule](OPERATIONS.md#crawlers). If pages still fail without them, the two ways out in DEC-24 remain.

2026-12-31, owner. Claude-SearchBot joins the list. With the other four gone, it sent 19,753 requests in 24 hours, and 7,020 of them were refused, nearly all of the errors that were left. The price is that Movie Night may not appear in Claude's search results. Google's crawlers got no errors in that time.

2027-01-01, owner. Blocking by name only worked until the next crawler came: after 17 hours with 19 refused requests, ExaSearchBot sent about 48,000 in nine hours, and 30,000 of them were refused. So the list is turned around: search engines, link previews and UptimeRobot are welcome, every other crawler is not. The rule also blocks `191.101.25.0/24`, where a scraper posing as Chrome sent about 9,000 requests. A crawler that hides behind a browser's name from other addresses still gets through. If that happens often, the paid plan in DEC-24 is the way out.

The same scraper came back 25 minutes later from `82.26.208.0/24`, at another hosting company, and sent about 23,000 requests in three and a half hours. The rule now blocks both companies' networks (AS395092 and AS396190). The price is that visitors whose VPN runs there are blocked too.

## DEC-26: Genres and years in the filters

2026-12-30. Several genres mean a title has all of them, because "comedy and horror" asks for both. A single genre stays a plain number in the address, so links to genre pages keep working and search engines see one address for each. First and last year replace the decade in the address: one filter instead of two that could contradict each other. An older link with `decade` still opens its list, without the decade.

## DEC-27: Following people

2026-12-31. A person has one button, "Follow", and no heart beside it: two ways to keep the same person would only raise the question of the difference. Films count when the person plays in them or directs them, not as a producer or in old footage. Films without a date stay out, because TMDB lists many that are never made. The date is that of the first release anywhere; once a film is on the watchlist, the one of the visitor's country replaces it.
