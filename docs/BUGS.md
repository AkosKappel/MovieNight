# Bugs

Known bugs, and fixed ones that teach something. Small bugs found and fixed within the same task do not need an entry.

**Severity:** S1 = data loss, security or app unusable | S2 = a feature is broken | S3 = minor or cosmetic.

## Open

| ID | Found | Severity | Bug and how to reproduce it | Notes |
| --- | --- | --- | --- | --- |

## Fixed

| ID | Fixed | Bug | Cause and fix | Test |
| --- | --- | --- | --- | --- |
| BUG-001 | 2026-12-26 | Settings and Credits in the footer often ignored clicks | The box of very large text is taller than its line, so the closing name covered the links above it. It takes no pointer events now. | `e2e/browse.spec.ts` |
| BUG-002 | 2026-12-26 | The poster jumped down after "Seen" | The new panel made the row of the grid taller, and the poster stands at its end. The panel has a row of its own. | `e2e/library.spec.ts` |
| BUG-003 | 2026-12-26 | After "Undo", later messages never went away | The button vanished with the focus still on it, so the message bar believed it was in use. An empty bar starts afresh. | `e2e/library.spec.ts` |
| BUG-004 | 2026-12-27 | "Seen" on a running show counted episodes not shown yet and forgot its specials | TMDB's count includes announced episodes. Only those up to the last one shown count, and they are added to what was marked. | `src/library/library.test.ts` |
| BUG-005 | 2026-12-27 | One failed request left a vote or a double bill without films until a reload | The details are asked for again every few seconds, and a film TMDB no longer has does not cost the others. | None |
| BUG-006 | 2026-12-27 | Quick taps on services or genres in a room undid each other | Each tap was built on the last answer of the server. It now builds on what was sent. | None |
| BUG-007 | 2026-12-27 | Restoring a copy merged collections of the same name and refused notes over 10,000 characters | Names only match lists that are not in the file, and notes have no limit there. | `src/library/library.test.ts` |
| BUG-008 | 2026-12-27 | Copies of titles nobody keeps stayed beyond TMDB's 6 months | They are dropped once per visit, except during an import. | `src/library/library.test.ts` |
| BUG-009 | 2026-12-27 | Search engines were told that composers and writers direct a film | The structured data used everyone shown under the title. It names the directors only. | `src/server/tmdb/tmdb.test.ts` |
| BUG-010 | 2026-12-30 | On a busy device an endless list could stop before its end | The observer can report "away" and "in sight" together, and only the first was read. The last one counts now. | `e2e/browse.spec.ts` |
| BUG-011 | 2027-01-01 | A vote could not be ended when the others had left, and blocked the room for its 24 hours | The room allowed a new round during a vote, but no page offered it. The host now can while waiting. | `e2e/room.spec.ts` |
| BUG-012 | 2027-01-01 | One title TMDB could not answer for stopped the refresh of the whole library | The ten answers of a request failed together, and the same ten were asked first every time. Each title fails alone now. | `src/library/refresh.test.ts` |

IDs run from `BUG-001` and are never reused. When a bug is fixed, move its row and name the test that covers it.
