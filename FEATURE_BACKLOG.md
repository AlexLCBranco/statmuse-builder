# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1 and up: a new item takes the highest SM number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; SM is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").
Dropped, never built, IDs not to be reused: SM-11 (2026-12-10, owner scrapped the ShotCreator button in "Other sites"; it became idea I-3), SM-9 (2026-12-07, owner found the Team leaders switch and said it is fine as it is), SM-2 (the number was skipped on 2026-11-18 and was never an item).

## Ready

### SM-12 — "Put on whiteboard": send the question to the gauntlet as a live stat card
**In short:** A new button copies the question you built, so one paste on the gauntlet's whiteboard makes a live table of those numbers.
**Batch:** B
From the owner, 2026-12-10 ("ok for everything then"), as part of the live stat card (gauntlet GT-35): he wants a
player's numbers on the whiteboard without pasting a dead screenshot, and he already builds the question here.
Blocked: waits for gauntlet GT-35
- A "Put on whiteboard" button in the question's row of buttons. It copies what gauntlet GT-35's report says its Stats
  widget reads (the player's ESPN id and name, the opponent, how many games, the stats picked).
- It is on only for questions the card can draw (a player, with or without an opponent, last N games or the season's
  games). For the others (quarters, "without player X", team leaders) it is off and says why in plain words: "The
  whiteboard card can't show this one yet."
- After the click a short line says what to do next: "Copied. Paste it on the whiteboard."
- Works at 390 px and 1280 px.
**Tests:** unit for what is copied and for which questions turn the button off; e2e desktop and phone; one `@live` test.

### SM-20 — "With" a teammate, next to "Without"
**In short:** A new "With" box asks for a player's numbers in the games a chosen teammate played, the opposite of "Without".
**Batch:** E
From the owner, 2026-12-10, with a screenshot of the Opponent / Vs player / Without row: "with player is also useful
here".
Today (`src/features/filters/Filters.tsx`, `src/domain/query.ts`): "Vs player" and "Without" (a teammate who sat out),
both free text with suggestions.
- First, before building anything: try the wording on StatMuse itself (owner's rule: never assume StatMuse
  understands), with at least three real questions, e.g. "Jamal Murray stats this season with Nikola Jokic", one with an
  opponent and one with last N games. Write the exact wording that works in the report. If StatMuse does not answer
  any wording right, stop: put `Blocked:` with what was tried and build nothing.
- A "With" box in the same row as "Without", same look, same suggestions, placeholder "A teammate who played", its own
  × to clear. It works wherever "Without" works (Player mode, a team typed in the Player box), and it is part of "save
  as default", "Clear all" and the recent searches.
- With and Without can both be filled; the question says both.
- The row still fits one line at 1280 px and the layout works at 390 px (this app is used on the phone).
**Tests:** unit for the question's text with With, with With + Without, with a team as the subject; e2e desktop and
phone; one `@live` test of a With question on StatMuse.
