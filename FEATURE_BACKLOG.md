# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1 and up: a new item takes the highest SM number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; SM is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").
Dropped, never built, IDs not to be reused: SM-40 (2026-12-25, no safe link to HoopsHype, so the owner keeps the Salary Swish button; it became idea I-5), SM-22 (2026-12-14, owner parked going public; not lost: it became idea I-4, with its whole spec), SM-11 (2026-12-10, owner scrapped the ShotCreator button in "Other sites"; it became idea I-3), SM-9 (2026-12-07, owner found the Team leaders switch and said it is fine as it is), SM-2 (the number was skipped on 2026-11-18 and was never an item).

## Ready

From the owner's batch of 2026-12-28 (Claude chat).

### SM-41 — Birthday, season numbers and shooting on the player's line
**In short:** The line under the question also says when the player was born, his main numbers this season and how he shoots.
**Batch:** A
**Why (owner, 2026-12-28, picture of "SAC · 20 · Rookie · Draft 2026, pick 7 · Arkansas 2025-26 · Detroit, MI"):** "can i get player birthdays and main stats and shooting splits here".
**What:**
1. Where: `src/features/bio/BioLine.tsx`, `src/domain/bio.ts`. The age "20" gets its birthday in the same piece: "20 · born 12 Mar 2006" (and "birthday today" on the day).
2. A second line under it, this season: "31.2 MIN · 18.4 PTS · 4.1 REB · 6.3 AST" then, apart, "FG 44.1% · 3P 36.8% · FT 81.0%", with "42 games" at its end.
3. The source is the one the line already uses (ESPN, `scripts/sync-bios.mjs`). First choice: read the season numbers from ESPN in the browser when a player is picked, so they are today's and cost no deployment. If ESPN does not let a page read them, they are synced once a day with the rest and the line says "through 27 Dec".
4. A field the source does not have is left out, never guessed. If ESPN has no birth date or no season numbers at all, build what it has and leave this item with a `Blocked:` line naming what is missing.
5. Phone (390 px): the second line wraps under the first; nothing is cut.
**Chosen in Claude chat, not yet confirmed by the owner:** which numbers are "main stats" (MIN, PTS, REB, AST); live from the browser first, a daily sync as the fallback.
**Tests:** unit: the line's words from fixtures (all fields; no birth date; no season yet). e2e desktop and phone: the two lines for a fixture player; one `@live`.
**Estimate:** build ~60 min · suite ~8 min

### SM-42 — One file of the players for the owner's other apps
**In short:** Nothing changes on screen: the players' faces and background are also written to one file that BetTracker reads.
**Batch:** A
**Why (owner, 2026-12-28):** BetTracker's player pages need "all this information" of the line (bettracker BT-318).
**What:** The sync scripts also write `data/players.json` at the repo's root (not in `public/`, so it is no request to the site): per player his name as searched, ESPN id, face address, number, team, birth date, first NBA season, draft (year, pick), colleges and home town, exactly what `faces.ts`, `bios.ts` and `players.ts` hold, plus `updated`. One test keeps it in step with those files. No salary in it.
**Tests:** unit: the file matches the data files for three fixture players; a player with no college has none.
**Estimate:** build ~25 min · suite ~8 min
