# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1 and up: a new item takes the highest SM number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; SM is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").
Dropped, never built, IDs not to be reused: SM-40 (2026-12-25, no safe link to HoopsHype, so the owner keeps the Salary Swish button; it became idea I-5), SM-22 (2026-12-14, owner parked going public; not lost: it became idea I-4, with its whole spec), SM-11 (2026-12-10, owner scrapped the ShotCreator button in "Other sites"; it became idea I-3), SM-9 (2026-12-07, owner found the Team leaders switch and said it is fine as it is), SM-2 (the number was skipped on 2026-11-18 and was never an item).

## Ready

From the owner's batch of 2026-12-29 (Claude chat, 27 numbered notes with pictures; the StatMuse builder ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo.

The header's three levels (owner, 2026-12-29): "i need the essentials on that statmuse builder header the still very important stuff but still less important on hover either because of size or whetever and everything lese i could want on links to other pages nthat have whatever information in depth". So, for a player and for a team: the line itself holds the essentials, a hover holds what matters but is too long for the line, and a link goes to a page with the depth. The items below follow it, and so does anything added to that header later.

A batch from the owner (2026-12-31, Claude chat, 24 numbered notes with pictures of his live apps; the StatMuse builder ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo: what they showed is written in each item. Choices he made in the chat are written as decided; what Claude chat chose alone is under "Chosen in Claude chat, not yet confirmed by the owner" in the item.

### SM-48 — Player header: does he have kids
**In short:** A player's header hover gets "Kids: yes / no / ?" that the owner sets once, and a link that searches it.
**Batch:** A
**Why (owner, 2026-12-31, note 7, "INFORMATION IF A PLAYER HAS A KID OR NOT", then "statmuse builder somewhere"; "sure" to the mark and the link together):** no free feed says it, so the builder cannot fill it in the way it fills age, draft and college.
**What:**
1. Where: the second level of the header (the hover), by the header's three-levels rule: not on the line itself.
2. A row "Kids" with three small choices: "yes", "no", "?" (the start value). One click saves it for that player, in the browser with the builder's other saved things, and it is part of the builder's export if there is one.
3. Beside it a link "search ↗" that opens a Google search for "<player's full name> children" in a new tab. It is always there, also after an answer.
4. Nothing is fetched and nothing is guessed: a player never marked shows "?".
**Tests:** e2e: mark a player "yes", reload, the hover shows "Kids: yes"; the link holds the player's name.
**Estimate:** build ~25 min · suite as the repo's full check

### SM-49 — Draft link: ESPN's page of that draft
**In short:** The header's draft link opens ESPN's list of that year's draft; Basketball-Reference stays as a smaller link in the hover.
**Batch:** A
**Why (owner, 2026-12-31, note 14, "theres gotta be a better view draft websiteto put here than basketball reference"; shown ESPN, NBA.com, Tankathon and RealGM as links, he said "espn i guess"):** the picture showed a player's header with "Draft 2026, pick 7 (SAC) ↗"; the link is `draftUrl` in `src/domain/bio.ts`, Basketball-Reference's page of the year.
**What:**
1. `draftUrl(year)` becomes `https://www.espn.com/nba/draft/rounds/_/season/<year>`. Before shipping, open it for 2026 and for an old year (2003): if ESPN has no page for old years, those years keep Basketball-Reference and the report says from which year.
2. In the hover's Draft row, a second, smaller link "career stats of this class ↗" to Basketball-Reference's page of that year (today's address), which shows each pick's NBA career numbers.
3. The link texts follow: "Every pick of the 2023 draft" (ESPN).
**Chosen in Claude chat, not yet confirmed by the owner:** keeping Basketball-Reference as the second link (said in the chat, he did not answer it).
**Tests:** unit: `draftUrl(2023)` and the second link's address (`bio.test.ts` changes with it).
**Estimate:** build ~15 min · suite as the repo's full check

### SM-50 — Narrow windows and split screen
**In short:** The builder stays usable in a half-screen window.
**Batch:** B
**Why (owner, 2026-12-31, notes 21 and 22, "we gotta fix the view of all our websites on smaller screens and split screens man its fucking terrible", "focus on calendarkit for those"):** CalendarKit goes first (CK-201) and writes the rules down; this item is the same pass here.
**What:**
1. Blocked until CalendarKit's CK-201 is built: read its `docs/NARROW.md` on that repo's `main` and follow the same rules and sizes (this site is private: the owner's screens only, by his standing rule written in that file).
2. Every tab: no sideways scroll, no text over other text, every control reachable; the header keeps its three levels.
3. A Playwright walk at those widths fails on sideways overflow or overlapping boxes, in the full check.
4. The report lists what each tab drops at each width.
**Tests:** e2e: the overflow walk.
**Estimate:** build ~60 min · suite as the repo's full check
