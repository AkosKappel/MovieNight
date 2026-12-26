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

IDs run from `BUG-001` and are never reused. When a bug is fixed, move its row and name the test that covers it.
