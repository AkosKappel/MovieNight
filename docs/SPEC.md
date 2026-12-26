# Specification

## Problem

Film and TV databases know everything and are tiring to use: dense pages, small pictures, lists without end. Streaming apps look better but only know their own catalogue.

**Goal:** the most enjoyable place to look up a film or show, find the next one and see where to watch it.

## Who it is for

- Someone who wants to know more about a film, show or person.
- Someone looking for the next thing to watch, with or without an idea of what.
- Film fans who keep a watchlist.
- A person or group who has to decide tonight.

As a portfolio project it also shows a polished interface, careful work with a third-party API and realtime coordination between devices.

## Principles

1. **The title is the star.** Large pictures and the title's own colours; the interface stays neutral.
2. **Everything is connected.** From any film, show, person, genre or series you can go on to the next.
3. **No account.** The library lives in the browser; a room needs only a name.
4. **Cinematic, but quick.** Large images never delay the answer or move the layout.
5. **Honest about data.** Availability shows its country and source, and missing data is said to be missing.

## Scope

Films and TV shows, equally. The features are listed in [FEATURES.md](FEATURES.md), their order in [ROADMAP.md](ROADMAP.md).

## Out of scope

| Not building | Why |
| --- | --- |
| AI recommendations or chat | Forbidden by TMDB's terms |
| Public reviews, comments, followers | No community behind them; they would be empty or fake |
| Accounts and cloud sync | The library works without them; export and import move it between devices |
| Infinite scrolling | Hides the footer and loses your place; lists have a "Load more" button |
| Drag and drop for collections | A lot of work, accessibility included, for little use |
| Playing films | We link to where a film can be watched |

## Quality bar

- WCAG 2.2 AA, usable with a keyboard and with reduced motion.
- Lighthouse on desktop: 95 or more for performance, 100 for accessibility.
- No layout shift from images or loading states.
- Works from 320 px to ultrawide.
- Readable errors with a way forward when TMDB is down or slow.
