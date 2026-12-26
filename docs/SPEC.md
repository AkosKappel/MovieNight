# Specification

## Problem

Choosing a film takes longer than it should. Streaming apps show endless rows, only their own catalogue, and nothing about whether a film fits the evening. In a group it is worse: everyone scrolls, nobody decides.

**Goal:** from "what should we watch?" to an agreed film in under two minutes.

## Who it is for

- Someone with a free evening and too many options.
- Two to eight people in one room, each with a phone.
- Film fans with a watchlist they never use when it matters.

As a portfolio project it also shows a polished interface, realtime coordination between devices and careful work with a third-party API.

## Principles

1. **Decide, do not browse.** Tonight gives three picks, not three hundred.
2. **Every pick has a reason** the user can check: length, service, shared director.
3. **No account.** The library lives in the browser; a room needs only a name.
4. **Cinematic, but quick.** Large images never delay the answer or move the layout.
5. **Honest about data.** Availability shows its country and source, and missing data is said to be missing.

## Scope

Films first. The features are listed in [FEATURES.md](FEATURES.md), their order in [ROADMAP.md](ROADMAP.md).

## Out of scope

| Not building | Why |
| --- | --- |
| AI recommendations or chat | Forbidden by TMDB's terms |
| Public reviews, comments, followers | No community behind them; they would be empty or fake |
| Accounts and cloud sync | The library works without them; export and import move it between devices |
| Infinite scrolling | Works against deciding; Discover has a "Load more" button |
| Drag and drop for collections | A lot of work, accessibility included, for little use |
| Playing films | We link to where a film can be watched |

TV shows are undecided (I-01 in the [backlog](BACKLOG.md#ideas)).

## Quality bar

- WCAG 2.2 AA, usable with a keyboard and with reduced motion.
- Lighthouse on desktop: 95 or more for performance, 100 for accessibility.
- No layout shift from images or loading states.
- Works from 320 px to ultrawide.
- Readable errors with a way forward when TMDB is down or slow.
