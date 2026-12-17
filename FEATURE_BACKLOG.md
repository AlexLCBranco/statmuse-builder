# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1 and up: a new item takes the highest SM number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; SM is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").
Dropped, never built, IDs not to be reused: SM-22 (2026-12-14, owner parked going public; not lost: it became idea I-4, with its whole spec), SM-11 (2026-12-10, owner scrapped the ShotCreator button in "Other sites"; it became idea I-3), SM-9 (2026-12-07, owner found the Team leaders switch and said it is fine as it is), SM-2 (the number was skipped on 2026-11-18 and was never an item).

## Ready

### SM-26 — Player line: age and which NBA year he is in, and the line redone to fit it all
**In short:** The line beside the player's question also shows his age and his NBA year ("Rookie", "2nd year", "4th year"), and the whole line is laid out again so team, age, year, salary, draft, college and country read cleanly on one line.
**Batch:** A
**What:** from the owner 2026-12-17, with a screenshot of the line as it is ("SAS · Draft 2023, pick 1 (SAS) ↗ · No US college · France ⓘ"): "add age and years in the league also like rookie year 2nd year 3rd year ... the salary batch is still not done so incorporate with whatever design that was gonna have or change it to fit this new information ... figure it out". Build right after SM-24 in the same session; this item owns the final layout of the line, SM-24 only supplies the salary.
- Age: whole years today, from the birth date in the same ESPN athlete record `sync:bios` already reads (store the birth date, not the age, so it stays right between syncs). No birth date in the data: no age shown.
- NBA year: "Rookie" for a first NBA season, then "2nd year", "3rd year" ... counting this season. Source: ESPN's experience value in that same record. Before using it, check it on five players against their draft year and one veteran who missed a whole season, and write in the report how ESPN counts; if it is missing for a player, show nothing for him, never a guess from the draft year alone. Undrafted players get a year too if ESPN has it.
- The line, in this order, split by the same dots as now: team (logo + code, SM-24) · age ("22") · year ("4th year") · salary ("$16.9M", SM-24) · draft ("Draft 2023, pick 1 (SAS) ↗") · college · country, then the ⓘ. Who he is now comes first, where he came from after. Age and year read as one pair ("22 · 4th year"); the hover on them shows the birth date and the first NBA season.
- It must stay one line on desktop from 1366 px wide with the longest real case in the data (find it: long college name + long country + all fields). If it does not fit, in this order: the drafting team "(SAS)" goes when it is the same as his team now; "No US college" is dropped (a real college stays); then college moves into the ⓘ hover. Nothing is ever cut with "…". The ⓘ hover keeps every fact in full, age and year included.
- Phone: wraps as today (SM-18 layout), same order.
- A missing field leaves no double dot and no gap.
**Tests:** unit: the year word for 0, 1, 2, 3, 10, 20 seasons of experience ("Rookie", "2nd year", "3rd year", "4th year", "11th year", "21st year") and for none; age on the day before, on and after a birthday; the line with every field, with no salary, with no birth date, with nothing but country; the three shrinking steps. e2e: Wembanyama shows SAS, an age, a year and (after SM-24) a salary on one line at 1366 px; the longest-case player has no horizontal overflow; phone layout has no horizontal scroll.

### SM-27 — Opponent row: spacing fixed
**In short:** The Opponent row lines up like the rows around it: same gap between the label, the "?" and the box, and the box starts where the other boxes start.
**Batch:** B
**What:** bug, from the owner 2026-12-17 with a screenshot ("spacings fucked here"): in the row "OPPONENT ? [Any team]" the "?" help mark sits between the label and the box with uneven gaps, and the box does not start on the same left edge as the other filter boxes (the "?" pushes it). Look at the live page first and compare every filter row. Fix: the "?" belongs to the label (a small fixed gap after the word, same as any other row that has a "?"), the label column keeps one fixed width for all rows so every box starts on the same vertical line, and the gap between label column and box is the same in every row. Check the With and Without rows in the same pass (same NameBox). Nothing else about the row changes.
**Tests:** e2e at 1366 and 1920 px and on the phone layout: the left edge of every filter box in the column is the same x (1 px tolerance); the gap from each "?" to its label is equal across rows that have one; no row is taller than before.
