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

From the owner's batch of 2026-12-29 (Claude chat, 27 numbered notes with pictures; the StatMuse builder ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo.

The header's three levels (owner, 2026-12-29): "i need the essentials on that statmuse builder header the still very important stuff but still less important on hover either because of size or whetever and everything lese i could want on links to other pages nthat have whatever information in depth". So, for a player and for a team: the line itself holds the essentials, a hover holds what matters but is too long for the line, and a link goes to a page with the depth. The items below follow it, and so does anything added to that header later.

### SM-43 — Salary: years left on the line, and a click to the whole contract
**In short:** The player's line says "$27.7M · 2 more yrs", and a click on it opens a page with his whole contract.
**Batch:** B
**Why (owner, 2026-12-29, note 17, picture of Draymond Green's line "GSW · 36 · 15th year · $27.7M · Draft 2012, round 2, pick 35 · Saginaw, MI"):** "lets revisit the salary thing on statmuse builder its a private app man gimme the best websites". Then: "when i wanna see the salary of the player i wanna see tha full contract like the salaries and whats seasons and if theres a player option team option no trade clause trade kicker", and "im open to getting directed to a pretty website that has all that informationon the little header on statmuse builder i essentially need the value for this season and how many more years said player has remaining on that contract".
**What:**
1. The line (`bioSalary` in `src/domain/bio.ts`, `src/features/bio/BioLine.tsx`): after the pay, the years left after this season, from the contract's last season already in `salaries.ts`: "$27.7M · 2 more yrs", "· 1 more yr", and "· last year" when the deal ends this season. No last season known: the pay alone, as today. When the line has to give up parts to fit, the years go before the pay does.
2. First find out and say in the hover which it is: whether ESPN's years count an option year as a year left (check a player with a known option). The hover keeps its full sentence and adds "(option years counted)" or "(option years not counted)". If it cannot be told, the hover says "per ESPN".
3. The pay and years together are a link to his whole contract on one site that shows each season's pay, player and team options, a no-trade clause and a trade kicker. First choice Spotrac: the owner opened Draymond Green's page there the same day and said "i really like that website" (contract, options, guarantee, cap and apron salary, and already his trade of that day). Looked up in Claude chat, 2026-12-29: a Spotrac player page needs Spotrac's own number for the player (`spotrac.com/nba/golden-state-warriors/draymond-green-10860/`, `spotrac.com/nba/player/_/id/82196/victor-wembanyama`), and the short address with the number alone lands on the right player (`spotrac.com/redirect/player/82196/` opened Victor Wembanyama's page); no address by name alone was found. So the link needs one number per player, kept in a data file like the other ids. Checked in Claude chat with a real (automated) browser, not signed in, 2026-12-29 20:25 UTC: `https://www.spotrac.com/nba/golden-state-warriors/contracts` loaded with no block and lists every player under contract with a link that holds his number (`https://www.spotrac.com/nba/player/_/id/10809/anthony-davis`, `…/id/6287/stephen-curry`, two-way players too); it already showed that day's trade. So the numbers are read from the 30 team contracts pages with the repo's own browser tool (Playwright), a page at a time with a pause between pages, into a data file like the other ids, and again by SM-47's daily job only if that job can do it the same way (else by hand when a player is missing). Also checked: `https://www.spotrac.com/search?q=Draymond+Green` loaded and its first result was Draymond Green (link `https://www.spotrac.com/redirect/player/10860`). So a player with no number yet (just signed, a name that does not match exactly) gets the link to that search with his name, which is still Spotrac, one click from his page; never a guess at a number. Salary Swish is the fallback only if Spotrac stops loading altogether. Test five players in a real browser, as SM-40 did for HoopsHype; one of them must have an option and one a trade kicker, so the page is seen to show them. If Spotrac cannot be reached for the right player every time, or turns the browser away, the link goes to his Salary Swish page (`src/domain/salaryswish.ts`) and the report says so. Never work around a site's block.
4. The "Salary Swish · Pay" button in Other sites stays.
5. Phone (390 px): the years wrap with the pay; the link is as easy to tap as the team button.
**Chosen in Claude chat, not yet confirmed by the owner:** the "Salary Swish · Pay" button stays although the line now links to a contract page.
**Tests:** unit: the words for 0, 1 and 3 years left and for no last season; the link for a fixture player. e2e desktop and phone: the line and its link; one `@live`.
**Estimate:** build ~60 min · suite ~8 min

### SM-44 — A "Trades" button in Other sites
**In short:** A player gets a "Trades" button in Other sites that opens every trade and signing of his, on Spotrac when it can.
**Batch:** B
**Why (owner, 2026-12-29, note 19):** "imma need trades that involved this player somewhere on statmuse builder gimme some ideas". Found in Claude chat: the hover box already lists his teams with how he got to each (SM-31) and has a link to every trade and signing (SM-32), and he asked without knowing they were there. So the one new thing is making it easy to find.
**What:** A button in the Other sites row, for a player only, with the small text "Trades". First choice: his Transactions tab on Spotrac, when SM-43 has his Spotrac number (owner, 2026-12-29, on that page: "this transactions section is really cool and it already got the new wizards information"); the button then reads "Spotrac · Trades". Without a number, or if SM-43 ended without Spotrac: the same page as the hover box's moves link (`movesLink`), reading "Basketball-Reference · Trades". The hover box keeps its link. Phone: it wraps with the other buttons.
**Tests:** unit: the button's address is the moves link's. e2e desktop and phone: the button is there for a player and not for a team.
**Estimate:** build ~15 min · suite ~8 min

### SM-45 — A team gets its own line: record, place and coach
**In short:** Picking a team shows a line under the buttons with its record, its place in the conference and its head coach, and more on hover.
**Batch:** C
**Why (owner, 2026-12-29, note 21, picture of "Warriors game log last 5 games" with the buttons and Other sites but no line under them):** "with teams i should get other stuff in here like full team salaries team owner gm whatever else u could think of nthat could be relevant im all ears". Of what Claude chat listed he cut the next game and injuries, and agreed to the split into three levels: "sure it works ill see what it looks like once it gets built".
**What:**
1. Where a player's line stands, when a team is picked (in Team leaders, and a team typed in the Player box).
2. On the line: the record and place ("18-13 · 6th West") and the head coach.
3. On hover (and the "i" button on a phone): of the record, home and away records, the last 10 and the streak; of the coach, the owner and the general manager, with "checked 29 Dec 2026"; of the team, its arena and city.
4. Sources: record, place, coach and arena from ESPN's free team record (the source the player's line uses), synced with the other data (and by SM-47's daily job once that ships); the line says nothing it does not have. Owner and general manager from one small file kept by hand for the 30 teams, with the date it was checked: fill it from each team's official site, list all 30 in the report for the owner to look over, and leave a team out when it is not sure. Never guessed.
5. The slot keeps its place while the data loads, as the player's line does. Phone: it wraps.
**Chosen in Claude chat, not yet confirmed by the owner:** owner and general manager are on hover, not on the line (he was asked and said the split works).
**Tests:** unit: the line and each hover from fixtures; a team with no coach known. e2e desktop and phone: a team's line and its hover; one `@live`.
**Estimate:** build ~90 min · suite ~8 min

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
