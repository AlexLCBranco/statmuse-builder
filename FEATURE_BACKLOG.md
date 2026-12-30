# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1 and up: a new item takes the highest SM number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; SM is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").
Dropped, never built, IDs not to be reused: SM-40 (2026-12-25, no safe link to HoopsHype, so the owner keeps the Salary Swish button; it became idea I-5), SM-22 (2026-12-14, owner parked going public; not lost: it became idea I-4, with its whole spec), SM-11 (2026-12-10, owner scrapped the ShotCreator button in "Other sites"; it became idea I-3), SM-9 (2026-12-07, owner found the Team leaders switch and said it is fine as it is), SM-2 (the number was skipped on 2026-11-18 and was never an item).

## Ready

From the owner's batch of 2026-12-29 (Claude chat, 27 numbered notes with pictures; the StatMuse builder ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo.

The header's three levels (owner, 2026-12-29): "i need the essentials on that statmuse builder header the still very important stuff but still less important on hover either because of size or whetever and everything lese i could want on links to other pages nthat have whatever information in depth". So, for a player and for a team: the line itself holds the essentials, a hover holds what matters but is too long for the line, and a link goes to a page with the depth. The items below follow it, and so does anything added to that header later.

### SM-46 — A team's links: payroll and the apron, draft picks, depth chart, moves
**In short:** A team gets links to its payroll and cap page (which says whether it is over the apron), its draft picks with their protections, its depth chart and its trades.
**Batch:** C
**Why (owner, 2026-12-29, note 21):** "draft picks should be on hover right thats sounds cool like if they own their pick this year and if they own other peoples picks the problem with that is getting the protections right so just direct me to a wesbite that has that i also need to know if the team is over the apron". Offered an estimate of the apron worked out in the app or a link: "some website probably has that information right just direct me there".
**What:**
1. Four links on the team's line (SM-45), after what it says: "Payroll & cap", "Draft picks", "Depth chart", "Trades".
2. Payroll & cap: the team's page on the same salary site SM-43's link ends up on (on Spotrac a team's pages need no number, only its name in the address; seen in a real browser on 2026-12-29, a team has its own pages `…/nba/golden-state-warriors/cap`, `…/apron`, `…/tax`, `…/transactions` and a draft page `…/nba/draft/team/_/team/gsw`: link "Payroll & cap" to the Cap page and add a fifth link, "Apron", straight to the Apron page; try Spotrac's team Transactions and Draft pages first for "Trades" and "Draft picks", and keep RealGM for the picks only if Spotrac's page does not spell out the protections). Before it ships, open it for three teams in a real browser and see that the page says where the team stands against the first and second apron; if it does not, use the one that does and say which in the report.
3. Draft picks: a page that lists the picks the team owns and owes with their protections in words. First try RealGM's future picks page for the team (said in Claude chat from memory, not opened that day); check it against one team with a known protected pick.
4. Depth chart: the team's depth chart on ESPN. Trades: the team's transactions on Basketball-Reference or ESPN, whichever lands on the team every time.
5. A link that cannot be made to land on the right team for all 30 is left out and named in the report. Nothing of these is worked out or shown in the app itself.
**Tests:** unit: the four addresses for three teams (one with a name ESPN writes its own way). e2e desktop and phone: the links are there for a team; one `@live`.
**Estimate:** build ~60 min · suite ~8 min

### SM-47 — The data updates itself once a day
**In short:** A player's team, age, face and salary are refreshed by themselves once a day, so a traded player shows his new team without anyone running anything.
**Batch:** D
**Why (owner, 2026-12-29, note 18, picture of a player's line):** "when does this update im curious he was just traded today". Found in Claude chat: never by itself; every sync is a script run by hand in a session (bios last on 2026-12-01, salaries on 2026-12-16). He asked for the downsides of a daily update, was told them, and went on.
**What:**
1. A scheduled job, once a day at a quiet hour: the ESPN syncs in their order (players, bios, faces, salaries, the teams' moves, and SM-45's team data once it exists). Not the Basketball-Reference sync: that site turns scripts away, it stays by hand.
2. A safety check before anything is saved: if a run would drop more than a few players, empty a field most players have, or change the team of an unlikely number of players at once, it keeps yesterday's files, fails loudly and changes nothing. The limits are numbers in one place.
3. It commits only when a file really changed, and then starts the one deployment itself (`scripts/deploy.mjs`: a workflow's own push starts no other workflow). A day with no change costs no deployment.
4. `data/players.json` (SM-42) is written by the same run.
5. A traded player shows his new team only once ESPN's own record has it; the hover box says when the data was last synced ("data from 29 Dec").
**Tests:** unit: the safety check (a normal day, a half-empty answer, a mass team change); the job's script with fixture answers changes nothing when nothing changed.
**Estimate:** build ~60 min · suite ~8 min
