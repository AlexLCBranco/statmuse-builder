# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1 and up: a new item takes the highest SM number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; SM is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").
Dropped, never built, IDs not to be reused: SM-22 (2026-12-14, owner parked going public; not lost: it became idea I-4, with its whole spec), SM-11 (2026-12-10, owner scrapped the ShotCreator button in "Other sites"; it became idea I-3), SM-9 (2026-12-07, owner found the Team leaders switch and said it is fine as it is), SM-2 (the number was skipped on 2026-11-18 and was never an item).

## Ready

### SM-34 — Recent: a "View more" button and a page with every past search
**In short:** Under the Recent list a "View more" button opens a History page with many more of your past searches, newest first, that you can filter, star, edit or run again.
**Batch:** E

From the owner, 2026-12-18 (screenshot of the RECENT list, each row with star, ×, Edit): "can i get a view more button here going to a place with more searches i dont really know how that would look like". The look was left to Claude chat. Today only the last 12 are kept (`MAX_RECENT` in `src/domain/recent.ts`).

What to build:
- Keep the last 300 searches (same shape, same storage; older ones drop off the end; starred ones are kept as today). The Recent list on the main screen still shows what it shows today.
- A "View more" button at the bottom of Recent opens a History page (its own address, Back returns to the builder): a filter box on top ("type a player, a team or a word"), then the searches grouped by day ("Today", "Yesterday", "Mon 14 Dec"), newest first, each row the question with the same star, × and Edit buttons, and a click on the question runs it as in Recent. A line on top says how many there are: "214 searches · the last 300 are kept".
- Empty and no-match states in plain words ("No searches yet.", "Nothing matches 'jokic'.").
- Searches made before this are kept; the list just starts growing from the 12 it has.

Tests (automatic): the 301st search drops the oldest unstarred one; View more opens the page and Back returns; grouping by day; the filter narrows by a word in any place of the question; star, × and Edit do the same as in Recent; the main Recent list is unchanged.
**Estimate:** build ~30–40 min · suite ~5 min
