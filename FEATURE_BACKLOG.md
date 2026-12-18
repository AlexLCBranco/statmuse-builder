# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1 and up: a new item takes the highest SM number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; SM is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").
Dropped, never built, IDs not to be reused: SM-22 (2026-12-14, owner parked going public; not lost: it became idea I-4, with its whole spec), SM-11 (2026-12-10, owner scrapped the ShotCreator button in "Other sites"; it became idea I-3), SM-9 (2026-12-07, owner found the Team leaders switch and said it is fine as it is), SM-2 (the number was skipped on 2026-11-18 and was never an item).

## Ready

### SM-31 — Player card: a "Teams" line, every team he played for and how he got there
**In short:** The player card gets a TEAMS line: each NBA team he has played for, in order, with the years and how he arrived (drafted, traded, signed, claimed off waivers).
**Batch:** D

From the owner, 2026-12-18 (screenshot of De'Aaron Fox's card: AGE, NBA, DRAFT, COLLEGE, FROM, PAY): "gimme a line here with the teams that he played for with how he got there".

Check first, before any screen work: today's card data comes from ESPN (`scripts/sync-bios.mjs`, `src/domain/bio.ts`), and nobody has proven that ESPN, or any free source, gives how a player joined each team. Candidates, both unproven: the Transactions list on his Basketball-Reference page, and NBA.com's player movement feed. Pick the one a sync script can read reliably and within that site's rules for automated reading; write what was tried in the report. If none works, build nothing, leave this item with a `Blocked:` line saying what is missing, and go on.

What to build once a source is proven: a sync step saves, per player, his stints oldest first (team, first and last season, how he arrived, date when known). The card shows a TEAMS line between DRAFT and COLLEGE, one stint per row in short sentences: "Sacramento Kings, 2017-18 to 2024-25: drafted (round 1, pick 5)." "San Antonio Spurs, 2024-25 to now: traded there in February 2025." A second spell with the same team is its own row. A stint whose "how" the source lacks shows the team and years with a dash for the how. Never guessed.

Tests (automatic, on saved sample data): a one-team player, a traded player, a signed free agent, a player with two spells at one team, a stint with no "how" (dash); the line is left out for a player with no data; the sync step's parser on a saved copy of the source's page.
**Estimate:** build ~40–60 min · suite ~5 min

### SM-32 — Player card: a link to the full details of every trade and signing
**In short:** Under the TEAMS line, one link opens the page that lists each of his trades and signings in full (who went where, for whom).
**Batch:** D

From the owner, 2026-12-18: "im sure theres a website that has the full trade/signing details that can get a direct link here too somewhere".

What to build: a link "Every trade and signing, in full ↗" on the card, under the TEAMS line of SM-31 (or under DRAFT if SM-31 was blocked). First choice: the Transactions part of his Basketball-Reference page, opened right at that part if the page has an address for it; the app already builds his Basketball-Reference address (`src/domain/sites.ts`). Check on the live page that the link lands on his transactions for three players (a long career with many trades, a one-team player, an undrafted player) and add it to `scripts/check-sites.mjs`. If Basketball-Reference has no such part, use the best free page that does (say which in the report); if none, `Blocked:` with what was found.

Tests (automatic): the link's address for three players; it is on the card with and without the TEAMS line; the site check passes.
**Estimate:** build ~10–15 min · suite ~5 min

### SM-33 — Player card: his stats against his hometown team, one click
**In short:** When a player is from a city with an NBA team, or near one, the FROM line gets a link that asks StatMuse for his stats against that team.
**Batch:** D

From the owner, 2026-12-18 (Fox's card: "FROM Houston, TX."): "on the from line if the place hes from has a team on the nba or on the vicinity gimme a direct link with the search players stats vs the houston rockets".

What to build: after the place on the FROM line, a link "His stats vs the Rockets ↗" that opens StatMuse with the question "<player> stats vs <team>", built the way the app builds its other questions. Which team: the place's distance to each NBA arena, worked out when the data is synced (the hometown's coordinates from a free place-lookup service with no key, saved in the data; arenas in a small table in the repo). Same city, or within 100 km (chosen in Claude chat, the owner said only "vicinity"): he gets the link. Two teams that close (Los Angeles, New York): one link for each. Outside the United States and Canada, or a place the lookup cannot find: no link, nothing guessed. If no free lookup service works from the sync script, fall back to "the same city name and state as a team's city" only, and say so in the report. No link to the team he plays for now is not a rule: a Rockets player from Houston still gets it (his games against them before he joined).

Tests (automatic, saved sample data): Houston, TX → Rockets; a suburb within 100 km → that team; a Los Angeles-area player → Lakers and Clippers; a place 300 km from any arena → no link; a player from abroad → no link; the question text for one player.
**Estimate:** build ~30–40 min · suite ~5 min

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
