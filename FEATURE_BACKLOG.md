# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1 and up: a new item takes the highest SM number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; SM is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").
Dropped, never built, IDs not to be reused: SM-22 (2026-12-14, owner parked going public; not lost: it became idea I-4, with its whole spec), SM-11 (2026-12-10, owner scrapped the ShotCreator button in "Other sites"; it became idea I-3), SM-9 (2026-12-07, owner found the Team leaders switch and said it is fine as it is), SM-2 (the number was skipped on 2026-11-18 and was never an item).

## Ready

### SM-35 — The first box is ready to type in as soon as the site opens
**In short:** On opening the site the cursor is already in the Player box, so typing works without a click.
**Batch:** A
Owner, 2026-12-20: "AS SOON AS I ENTER STATMUSE BUILDER THE PLAYER NAME BOX HAS TO BE ALREADY SELECTED SO THAT TYPING ALREADY WORKS". Checked in the code: `focusFirst` (`src/app/App.tsx`) runs after Clear all and on a missing subject, never on load.
- On load, focus the first box: Player, or Team when the site opens in Team leaders (the saved default or a shared link). Use `focusFirst`.
- Desktop only. On a phone it stays as today: focusing would throw the keyboard up over the page.
- The list of recent searches does NOT drop open by itself on load; it opens on the first click or key, as today. If focusing always opens it, open it only once he types or clicks.
- Also when the tab is opened from a link with a question already filled in: the cursor still goes to the first box, nothing is cleared, and Ctrl+Enter keeps working.
- Tests: e2e desktop: load, type "luka" with no click, the Player box has it; load in Team leaders, the Team box has focus; phone project: nothing is focused on load.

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
