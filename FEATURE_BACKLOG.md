# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1 and up: a new item takes the highest SM number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; SM is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").
Dropped, never built, IDs not to be reused: SM-22 (2026-12-14, owner parked going public; not lost: it became idea I-4, with its whole spec), SM-11 (2026-12-10, owner scrapped the ShotCreator button in "Other sites"; it became idea I-3), SM-9 (2026-12-07, owner found the Team leaders switch and said it is fine as it is), SM-2 (the number was skipped on 2026-11-18 and was never an item).

## Ready

### SM-29 — Salary: the whole contract on hover
**In short:** Pointing at the player's salary on the line under the buttons shows his whole contract: years, total, each season's pay, option years and when it ends.
**Batch:** C
Blocked: no free source for the whole contract was found (2026-12-17). ESPN's record has only this season's pay and how many seasons are left (the line already shows both): no later seasons' pay, no total, no option years. Basketball-Reference's contracts page turns scripts away (HTTP 403). Is there a source you want used (a site you have checked, or a file you paste in), or should this wait? 
**What:** from the owner 2026-12-17, pointing at SM-24 (salary on the player line, built in v0.41.0): "full contract on hover please". Build after SM-26, which owns the line's layout and already puts a hover on age and year. The hover on the salary shows, as far as the data has it: length and total ("4 years, $55.2M"), one row per season with that season's pay (this season marked), which seasons are a player option or a team option, and the year he becomes a free agent. Source: first check what the ESPN record `sync:bios` already reads holds about the contract; if it has only this season's pay, look for another free source that can be read at sync time and name it in the report before using it. Whatever a source does not have is left out of the box, never guessed; if nothing beyond this season's pay can be had for free, build nothing, say so in the report and leave this item in the backlog as blocked. The box follows the same hover style as the ⓘ box, stays open while the pointer is on it, and on the phone opens with a tap. The ⓘ box also lists the contract.
**Tests:** unit: the box for a full contract, one with a player option, one with only this season known (no box beyond the salary), none. e2e: hovering Wembanyama's salary shows a row per season and marks this season; the box never leaves the window at 1366 px; phone: a tap opens it and a tap outside closes it.

### SM-30 — Swap also works on the With player
**In short:** With one player in the With box, a swap button turns "Deni Avdija ... with Ja Morant last 10 games" into "Ja Morant ... with Deni Avdija last 10 games"; with two or more players there, no swap.
**Batch:** C
**What:** from the owner 2026-12-17, with a screenshot ("Deni Avdija game log with Ja Morant without Damian Lillard last 10 games"): "these should also get the swap players option maybe word it differently ... deni avdija stats with ja morant last 10 games --switch-- ja morant stats with deni avdija last 10 games if theres more than 1 there then i guess its unswitchable". Today "⇄ Swap players" (after "Clear all") only swaps the main player with the VS player.
- Player mode, exactly one player in With: the swap is offered. It puts the With player in the Player box and the old main player in With; every other filter stays as it is (stat, quarter, court, result, opponent, Without, time span).
- Two or more players in With (SM-23): not offered for With.
- The button says what you get, not just "Swap players": "⇄ Ja Morant with Deni Avdija". The VS swap is worded the same way ("⇄ Devin Booker vs Luka Doncic"). With both a VS player and one With player set, both buttons show; if the row would not fit one line, they share one "⇄ Swap" button that opens the two choices.
- Team in the Player box or Team leaders mode: no With swap.
- The owner's rule: before shipping, ask StatMuse the swapped question for three real pairs and check it answers for the new main player; write the three in the report.
**Tests:** unit: the swap with one With player keeps every other filter; none offered with 0 or 2 With players, with a team as Player, in Team leaders; the button text for both kinds. e2e: Avdija + With Morant + Without Lillard + last 10 games, click the swap, the question reads "Ja Morant game log with Deni Avdija without Damian Lillard last 10 games" and the link matches; the button row stays on one line at 1366 px.
