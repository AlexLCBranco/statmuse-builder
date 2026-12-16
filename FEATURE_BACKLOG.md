# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1 and up: a new item takes the highest SM number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; SM is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").
Dropped, never built, IDs not to be reused: SM-22 (2026-12-14, owner parked going public; not lost: it became idea I-4, with its whole spec), SM-11 (2026-12-10, owner scrapped the ShotCreator button in "Other sites"; it became idea I-3), SM-9 (2026-12-07, owner found the Team leaders switch and said it is fine as it is), SM-2 (the number was skipped on 2026-11-18 and was never an item).

## Ready

### SM-23 — Several players in With and Without, several teams in Opponent
**In short:** The With box, the Without box and the Opponent box each take more than one name ("without Luka Dončić and Kyrie Irving", "vs Celtics and Knicks").
**Batch:** A
From the owner, 2026-12-15: "i should be able to select multiple players on the without box and with box cause currently i can only select one maybe that would also work for the opponent(s) box".
Checked on StatMuse by Claude chat, 2026-12-15, one question each, all three understood with both names in the answer: "anthony davis stats this season without luka doncic and kyrie irving" (23 games without both), "lebron james stats this season with luka doncic and austin reaves" (29 games with both), "lebron james stats vs celtics and knicks last season" (2 games, both teams). Three names in one box were NOT tested.
- `withPlayer`, `without` and `opponent` (domain/query.ts) become lists. Each picked name is a chip in the box with its own ✕; typing adds the next one; Backspace in an empty input removes the last chip. The line "Clear" button of the box empties it.
- The question joins the names with "and": two → "A and B"; three or more → "A, B and C". Order = the order picked.
- Limit: 3 names per box. At 3 the input says "3 is the most StatMuse answers well" and takes no more. Before shipping, ask StatMuse one 3-name question per box and read the answer: if a box's 3-name question is not understood, that box's limit is 2; write what was asked and what came back in the report.
- Without means none of them played; With means all of them played; Opponent with two teams means games against either. Say so in each box's "?" help with one example.
- Everything that reads these boxes follows: the address (`url.ts`: repeatable or comma-separated, old one-name links keep working), Recent, favourites, "save as default" (these three boxes still always start empty), the "Other sites" links (`sites.ts`: a site that takes only one name or team gets the first and the link's tooltip says so), ⇄ Swap players (untouched), the too-many-filters warning in query.ts (count a box once, however many names it holds).
- Team leaders mode: With and Without stay hidden as today; Opponent takes several teams there too.
- Phone (390 px): chips wrap inside the box; the box grows, the page gets no sideways scroll.
**Tests:** unit: the question text for 1, 2 and 3 names in each box and all three together; old single-name links parse; the 3-name limit; sites.ts with two names. e2e desktop + phone: pick two players in Without, the question reads "… without A and B", remove the first chip, it reads "… without B". One `@live` test.
