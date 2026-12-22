# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1 and up: a new item takes the highest SM number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; SM is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").
Dropped, never built, IDs not to be reused: SM-22 (2026-12-14, owner parked going public; not lost: it became idea I-4, with its whole spec), SM-11 (2026-12-10, owner scrapped the ShotCreator button in "Other sites"; it became idea I-3), SM-9 (2026-12-07, owner found the Team leaders switch and said it is fine as it is), SM-2 (the number was skipped on 2026-11-18 and was never an item).

## Ready

### SM-37 — Without on the left, With on the right
**In short:** The Without box and the With box swap places: Without comes first.
**Batch:** A
Owner, 2026-12-22: "the without box should appear on the left and thw with box on the right cause the without box is used more frequently".
- `src/features/filters/Filters.tsx`: in the row the two share, Without is the left box and With the right one, in Player and in Team leaders; Tab goes Without then With. On the phone layout Without is the upper one.
- The question's wording, the saved defaults and "Swap players" (SM-30) do not change.
- Tests: e2e: the Without box's left edge is left of the With box's, in both modes.
