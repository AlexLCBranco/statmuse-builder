# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1 and up: a new item takes the highest SM number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; SM is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").
Dropped, never built, IDs not to be reused: SM-22 (2026-12-14, owner parked going public; not lost: it became idea I-4, with its whole spec), SM-11 (2026-12-10, owner scrapped the ShotCreator button in "Other sites"; it became idea I-3), SM-9 (2026-12-07, owner found the Team leaders switch and said it is fine as it is), SM-2 (the number was skipped on 2026-11-18 and was never an item).

## Ready

### SM-24 — Player line: his team now and his salary
**In short:** Next to "Draft 2023, pick 1 (SAS) · No US college · France", the line also shows the player's current team and this season's salary.
**Batch:** A
Blocked: the team half shipped in v0.39.0; the salary half is not built. ESPN's player record does carry this season's salary (Wembanyama $16,868,245, Curry $62,587,158, Tatum $58,456,566, Giddey $25,000,000; none for LeBron James), but it could not be checked against a second public page: HoopsHype and Spotrac answered 402, Basketball-Reference 403. Use ESPN's salary without that check, or name a second page to check it against?
From the owner, 2026-12-16 ("can we put player salary and team here").
- Team: the player's team now, already in the bios data (SM-8), as logo + code at the start of the line; a click picks that team in the builder's Team leaders (same as picking it by hand).
- Salary: this season's salary, short ("$13.8M"), with the contract's last season in the hover if the source has it. Source: the same ESPN public data `sync:bios` already reads, if its player record carries the salary. Check that first on five players against a second public page; if ESPN does not have it, or it is wrong, do not use another source on your own: build the team part, and leave this item in the backlog with a `Blocked:` note saying what you found.
- A player with no salary in the data shows no salary (no "$0", no "unknown"). The line stays one line on desktop; on the phone it may wrap as it does now.
**Tests:** unit: the line for a player with team and salary, with team only, with neither; e2e: Wembanyama shows SAS and a salary; phone layout has no horizontal scroll.

### SM-25 — Team leaders with "League (NBA)": the NBA logo in the question box
**In short:** When League (NBA) is picked in Team leaders, the question box shows the NBA logo at the right, where a team's logo shows.
**Batch:** A
From the owner, 2026-12-16.
- Same place and size as a team's logo (SM-21), room kept from the first paint. Use the logo from the same image host as the team logos; alt text "NBA logo". No number beside it.
- GO_PUBLIC.md: add the NBA logo to the list of borrowed images to review before the site goes public.
**Tests:** unit: league → a picture of kind "league" (the test "no team (or the whole league): no logo" changes for the league half); e2e: League (NBA) shows the logo, clearing the team removes it.
