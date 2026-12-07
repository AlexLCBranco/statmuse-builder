# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1, SM-2, ... (never reused; SM is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").

## Ready

### SM-9 — Player / Team leaders switch that cannot be missed
**In short:** The switch between Player and Team leaders becomes as big and clear as the "How" buttons.
**Batch:** A

From the owner, 2026-12-07: "what happened to the team leaders tab", then "bring it back". Checked on the live site
(v0.27.0) that day: Team leaders is still there, but as small dim grey text at the top left next to "Player", far
from the rows of buttons he actually uses, so it reads as gone.
- Player and Team leaders become two buttons with the same size, shape and colours as the "How" choices (the chosen
  one filled orange), still in the top line, at its left. The dim, unchosen one must be plainly readable.
- The top line keeps its height; the page still fits one screen with no scrolling; phone layout keeps both visible.
- Nothing else changes (addresses, back / forward, the gear, what each place asks).
- Tests: e2e that both buttons are visible at desktop and phone sizes and switch the place; update header checks.
