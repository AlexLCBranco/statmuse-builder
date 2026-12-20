# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1 and up: a new item takes the highest SM number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; SM is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").
Dropped, never built, IDs not to be reused: SM-22 (2026-12-14, owner parked going public; not lost: it became idea I-4, with its whole spec), SM-11 (2026-12-10, owner scrapped the ShotCreator button in "Other sites"; it became idea I-3), SM-9 (2026-12-07, owner found the Team leaders switch and said it is fine as it is), SM-2 (the number was skipped on 2026-11-18 and was never an item).

## Ready

### SM-36 — Without (and With) in Team leaders
**In short:** Team leaders can be asked "without" a player, like "Grizzlies points leaders last 5 games without Ty Jerome".
**Batch:** A
Owner, 2026-12-20: "add the without and with here on the team leaders section like grizzlies point leaders last 5 games without ty jerome very important". Checked in the code: `HIDDEN_IN_LEADERS` (`src/domain/availability.ts`) hides both boxes in leaders mode.
- Checked on StatMuse from Claude chat, 2026-12-20, through a summarising tool (not read word by word): `/nba/ask/grizzlies-points-leaders-last-5-games-without-ty-jerome` answers "… the most points per game for the Grizzlies in the last 5 team games without Ty Jerome": WITHOUT WORKS. `…-last-5-games-with-ja-morant` answered "in the last 5 team games" with no "with" in the sentence: WITH LOOKS IGNORED.
- Without: show the box in Team leaders for a team (not for "League (NBA)"), same box as Player mode (up to 3 names, same help with a leaders example). The question puts "without X" where Player mode puts it.
- With: before building it, open three leaders questions with "with <player>" on StatMuse (different teams and periods) and compare each with the same question without it. Build the With box only if StatMuse's answer changes and names the player; if it ignores it, leave With out of Team leaders and say so in the report (the owner asked for both; a box StatMuse ignores gives wrong answers).
- Also check one question with two names ("without A and B") and one with a quarter and a period together; anything StatMuse does not answer is not offered (the rule in `availability.ts`).
- Both boxes join "save current selection as default" and the share link, as in Player mode. Clear all and the per-row clear work on them.
- Tests: unit: the leaders question with one and with three "without" names; the boxes are offered for a team and not for the League; e2e (one `@live`): pick Grizzlies, Points, Last 5, Without Ty Jerome: the question and the link match the ones above.
