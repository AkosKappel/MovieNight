# Roadmap

Each phase ends with a deployed, tested app. Accessibility, tests and performance belong to every phase. Work items are in [BACKLOG.md](BACKLOG.md).

| Phase | Goal | Finished when |
| --- | --- | --- |
| **1. Foundation** | One film page that looks and feels like the final app, live on the internet | A film page with trailer, cast and availability is deployed; CI is green; the rendering risk (RISK-1) is settled |
| **2. Discover** | Find any film | Search, filters and people pages work, and a filtered view can be shared as a link |
| **3. Tonight** | The app's main promise | Time, services and mood give three picks with reasons; choosing one dims the lights; double bills work |
| **4. Library** | A reason to come back | Watchlist, viewings, ratings and collections survive a restart and move between browsers; Letterboxd import works; Tonight uses the library |
| **5. Rooms** | Decide together | Several phones vote in one room, survive a lost connection and see the match at the same time |
| **6. Extras and launch** | Ready for the portfolio | Six degrees, share images and release calendar are in; README has screenshots; the case study is published |

## Why this order

- The film page comes first because it exercises the whole stack: token, cache, images, rendering and deployment.
- Tonight comes before the library because it is the idea that sets the app apart, and it works without saved data.
- Rooms reuse Tonight's picks and the library's services, so they come after both.

If time runs short, phases 1 to 3 and 5 make a complete showcase. Phase 6 extras can be dropped one by one.
