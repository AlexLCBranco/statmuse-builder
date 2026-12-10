# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1 and up: a new item takes the highest SM number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; SM is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").
Dropped, never built, IDs not to be reused: SM-9 (2026-12-07, owner found the Team leaders switch and said it is fine as it is), SM-2 (the number was skipped on 2026-11-18 and was never an item).

## Ready

### SM-10 — The player suggestions open under the box, never over it
**In short:** When you type a player's name, the list of suggestions opens below the box, so you can still see what you typed.
**Batch:** A
From the owner, 2026-12-10, with a screenshot (typed "Y" in Player: the first suggestion, "Yang Hansen", sits where the
text box is, and the list runs down over the STAT, QUARTER, COURT, OPPONENT and VS PLAYER rows): "the suggestion box is
going over the actual text box here".
- The list starts right under the box's bottom edge, in every box that suggests (Player, Vs player, Opponent, team),
  at 1280 px and at 390 px.
- When there is no room under the box (phone, keyboard open), the list gets shorter and scrolls; it never moves up
  over the box.
**Tests:** e2e, desktop and phone: with the list open, the box's rectangle and the list's rectangle do not overlap, in
each box that suggests.

### SM-11 — "Other sites": a button for what ShotCreator used to show
**In short:** The "Other sites" row gets one more button, for a site that does what ShotCreator did before it shut down.
**Batch:** A
From the owner, 2026-12-10, with a screenshot of the row (Hoop Rotations, ESPN, Basketball-Reference, CraftedNBA,
NBA.com): "put like shotcreator crying emoji in here".
Blocked: ShotCreator is gone (owner, 2026-12-10: "the crying emoji is because its gone man"), so what did it show that you want back in this row: which numbers or picture, for a player or a team? Claude searched on 2026-12-10, did not find the site and does not know what it showed; with the answer Claude looks for a free site that still does it.
- Once a site is chosen: same button as the others (name, a few plain words, ↗), opening the current player's page there, and
  off with a plain reason when the site has no page for him (as CraftedNBA, SM-5).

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
