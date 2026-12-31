# Roadmap

Each phase ends with a deployed, tested app. Accessibility, tests and performance belong to every phase. Work items are in [BACKLOG.md](BACKLOG.md).

| Phase | Goal | Finished when |
| --- | --- | --- |
| **1. Foundation** | One film page that looks and feels like the final app, live on the internet | A film page with trailer, cast and availability is deployed; CI is green; the rendering risk (RISK-1) is settled |
| **2. Catalogue** | Find and explore any film or show | Lists, search and filters work and can be shared as links; films, shows, seasons, episodes, people, series, studios and themes have their pages; the app speaks English, Slovak and Hungarian; search engines can read it |
| **3. Library** | A reason to come back | Watchlist, viewings, ratings, episodes and collections survive a restart and move between browsers; Letterboxd import works |
| **4. Tonight** | An answer for this evening | Time, services and mood give three picks with reasons; choosing one dims the lights; double bills work; the watchlist can be used |
| **5. Rooms** | Decide together | Several phones vote in one room, survive a lost connection and see the match at the same time |
| **6. Extras and launch** | Ready for the portfolio | Six degrees, share images and release calendar are in; the app can be installed and the library works offline; README has screenshots; the case study is published |
| **7. Owner's review** | Better in the hand | The owner's notes on the finished app are worked in |
| **8. Personal and seasonal** | An app that knows its user | The library suggests, marks known faces and progress, and says what is coming and what can be streamed; a second daily puzzle; seasonal panels |
| **9. Longer evenings and looking back** | More ways in and back | Tonight answers with episodes, a series becomes a marathon, two titles can be compared; the library shows a world map and tells the story of a year |
| **10. Gaps in the catalogue** | What other catalogues have | A trending list, several genres and any years in the filters, favourite titles, people to follow |

## Why this order

- The film page comes first because it exercises the whole stack: token, images, rendering and deployment.
- The catalogue is the app itself ([DEC-13](DECISIONS.md#dec-13-a-film-and-tv-catalogue-with-tonight-as-one-feature)). Phases 1 and 2 are the MVP.
- Languages come before the features that add most of the text.
- The library comes before Tonight, which can then skip watched films and pick from the watchlist.
- Rooms reuse Tonight's picks and the library's services, so they come after both.

If time runs short, phases 1 to 3 make a complete app. Tonight and Rooms add what other catalogues do not have. Phase 6 extras can be dropped one by one.
