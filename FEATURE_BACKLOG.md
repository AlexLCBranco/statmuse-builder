# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1 and up: a new item takes the highest SM number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; SM is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").
Dropped, never built, IDs not to be reused: SM-40 (2026-12-25, no safe link to HoopsHype, so the owner keeps the Salary Swish button; it became idea I-5), SM-22 (2026-12-14, owner parked going public; not lost: it became idea I-4, with its whole spec), SM-11 (2026-12-10, owner scrapped the ShotCreator button in "Other sites"; it became idea I-3), SM-9 (2026-12-07, owner found the Team leaders switch and said it is fine as it is), SM-2 (the number was skipped on 2026-11-18 and was never an item).

## Ready

From the owner's batch of 2026-12-29 (Claude chat, 27 numbered notes with pictures; the StatMuse builder ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo.

The header's three levels (owner, 2026-12-29): "i need the essentials on that statmuse builder header the still very important stuff but still less important on hover either because of size or whetever and everything lese i could want on links to other pages nthat have whatever information in depth". So, for a player and for a team: the line itself holds the essentials, a hover holds what matters but is too long for the line, and a link goes to a page with the depth. The items below follow it, and so does anything added to that header later.

A batch from the owner (2026-12-31, Claude chat, 24 numbered notes with pictures of his live apps; the StatMuse builder ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo: what they showed is written in each item. Choices he made in the chat are written as decided; what Claude chat chose alone is under "Chosen in Claude chat, not yet confirmed by the owner" in the item.

A batch from the owner (2027-01-01, Claude chat, 22 numbered notes with pictures of his live apps; the statmuse-builder ones are below, each with its number in that list). His words are in quotes. Pictures are not in the repo: what they showed is written in each item. Choices he made in the chat are written as decided; what Claude chat chose alone is under "Chosen in Claude chat, not yet confirmed by the owner" in the item.

### SM-51 — The header in two zones
**In short:** The top of the page is the question and its buttons on the left and the player's card on the right, with the other sites in one row of names.
**Batch:** A
**Why (owner, 2027-01-01, note 18, "this cant be the best design for the stamuse builder header gimme some other options"; of three drawn layouts he chose A, the two zones):** the picture showed the header on "Luka Doncic game log last 5 games": the question, its address, five buttons, then the player's details squeezed into what was left of the buttons' line, "#77" and his photo alone at the far right, and ten "Other sites" chips with a description each, on two lines.
**What:**
1. Left zone: "Your question", the question, its address, then Ask StatMuse, Copy question, Copy link, Put on whiteboard, Clear all.
2. Right zone, a card about 230 px wide: photo, "#77 · LAL · 27", "9th year · $49.5M, 2 more yrs", and four small tiles, min, pts, reb, ast. What does not fit the card (born, draft, college, country, the shooting line) is in the player's box (SM-52), opened by the card's ⓘ or by hovering it, as today.
3. Under the left zone, "Other sites" in one row: the site's name alone on each chip, its words ("When he plays", "On/off, news") in the hover text. Chips that do not fit wait behind "+4".
4. A question with no player has no card, and the left zone takes the width.
5. Phone width: the card goes under the question, full width; the buttons wrap.
**Chosen in Claude chat, not yet confirmed by the owner:** the sites' descriptions move to the hover text (he was told; he did not object).
**Tests:** e2e, desktop and phone: the card is right of the question at 1900 wide and under it at 390; no chip wraps to a second line at 1900.
**Estimate:** build ~60 min · suite ~5 min

### SM-52 — The player's box in short lines
**In short:** Every row of the player's box is one short line of facts, not a sentence.
**Batch:** A
**Why (owner, 2027-01-01, note 19, "same for this section"; of three drawn versions he chose B, the same rows cut to one line each):** the picture showed the box for Luka Doncic: rows Season, Age, NBA, Kids, Draft, Teams, College, From, Pay, Updated, each a full sentence ("He played 27 games this season. Each game: 35.9 minutes…").
**What:**
1. Same rows, same order, same links. Each is one line:
   - Shooting: "46.0 FG · 36.2 3P · 84.0 FT"
   - Age: "27 · born 28 Feb 1999"
   - NBA: "9th season · since 2018-19"
   - Kids: "yes · no · ?" and "search ↗", as today (SM-48)
   - Draft: "2018 · round 1, pick 3 · ATL" and "every pick ↗"
   - Teams: "DAL 2018-24 → LAL 2025- (traded Feb 2025)" and "↗" (SM-31, SM-32)
   - From: "Ljubljana, Slovenia · no US college" (the College row joins it)
   - Pay: "$49.5M this season · deal ends 2028-29"
   - last line, grey: "Data from 1 Jan"
2. The Season row goes: its averages are on the header's card (SM-51). Its shooting numbers stay, as the Shooting row.
3. A player with many teams: the Teams row may run to two lines; nothing else wraps at the box's width.
**Chosen in Claude chat, not yet confirmed by the owner:** dropping the Season row (he was told with the options; he chose B without objecting).
**Tests:** unit: each row's text for a drafted player, an undrafted one and one with seven teams. e2e: the box is at most half as tall as before for the player of the picture.
**Estimate:** build ~40 min · suite ~5 min

### SM-53 — databallr in "Other sites"
**In short:** "Other sites" gains databallr: the player's dashboard and his last games against his season.
**Batch:** A
**Why (owner, 2027-01-01, note 11, "incorporate databallr to everything thats relevant lets talk about it really cool website"; in the chat he said "im fine with ur suggestions": links first, its data later as an idea):** databallr (https://databallr.com, free) has tools the owner wants one click away. Read on 2027-01-01: its home page and llms.txt list only tool addresses (`/wowy`, `/StatLineShift`, `/last-games`, `/matchups`, `/dashboard`, `/live`), no address that opens a tool on one player, pair or game. So step 1 of this item is to find out, in a browser, whether a tool's address changes when a player (or pair, or game) is picked. Where it does, the link opens the tool already on him; where it does not, the link opens the tool and its hover text says "pick the player there". Never guess an address pattern.
**Addresses read in a browser (2027-01-02, Claude chat), so "step 1" is done for these:** player ids are the NBA's; a name is lower case with dashes and no apostrophe (`deaaron-fox`). Stat Line Shift: `https://databallr.com/StatLineShift/<TEAM>/<year>/<year>/<player id>,<teammate id>/regular` (NBA code in capitals, a season by its end year: `NYK/2027/2027/1626157,1628973/regular` is Towns with and without Brunson; the first id is the player whose line is shown; one id alone opens on him, `-` opens on the team). WOWY: `https://databallr.com/wowy?team=NYK&from=2027&to=2027` (on the team; an address with players picked was not read). Last X Games: `https://databallr.com/last-games/<player id>/<first-last>` (always opens on his last 5; `?games=10` was ignored). A player's table: `https://databallr.com/stats/player/<first-last>/<player id>`. Dashboard: no address on one player was read. Matchup Matrix is one player against another, not two teams: `https://databallr.com/matchups/<id>/<first-last>/<id>/<first-last>/<from year>/<to year>`; no address for two teams was found. A day: `https://databallr.com/live/<YYYY-MM-DD>`. A game: `/live/<date>/game/<its own game id>` with `?tab=lineups`, `pre-game`, `play-by-play`, `shots`, `flow`, `team`, and `?beyond=1` for the box score with potential assists: its game ids are not the NBA's (21718407 for SAS at WAS, 2027-01-01), so only the day can be linked.
**What:**
1. Two chips in "Other sites": "databallr" (the player's Dashboard; hover: "Percentiles against his peers") and "databallr · last games" (Last X Games; hover: "Last 10 against his season").
2. They follow SM-51's row: names on the chips, words in the hover.
**Tests:** unit: the two links of a player.
**Estimate:** build ~20 min · suite ~5 min

### SM-54 — "Other sites": the league's transactions
**In short:** "Other sites" gains a "Transactions" chip: every trade, signing and waiver in the league that really happened, newest first.
**Batch:** A
**Why (owner, 2027-01-01, Claude chat, "whats the best place to find nba trades and transactions not news of shit possibly happening just the news of when something actually happens", then "i want a direct link to it displayed somewhere"; asked whether it goes on calendarkit's Slate or here he said "both"; the other half is calendarkit CK-208):** the "Trades" chip (SM-44) is one player's moves; this is the whole league's, for when he wants to see what was done today. The page is Spotrac's, https://spotrac.com/nba/transactions (address checked on 2027-01-01 by a web search; free). He said on 2026-12-29 that he likes Spotrac's transactions section a lot.
**What:**
1. One chip in "Other sites", "Transactions", shown for a player, a team and the league alike: it is the same page for all three. Hover: "Trades and signings that are done, whole league".
2. It opens https://spotrac.com/nba/transactions in a new tab. It is one fixed address, so Spotrac turning this repo's browser away (SM-43) does not matter here: nothing is looked up, and the tests never open it.
3. It follows SM-51's row: the name on the chip, the words in the hover. It sits after the player's "Trades" chip when there is one.
**Chosen in Claude chat, not yet confirmed by the owner:** the chip's name, its hover text and its place in the row.
**Tests:** unit: the link of a player, a team and the league is that address.
**Estimate:** build ~15 min · suite ~5 min

From Claude chat, 2027-01-02 (the owner read databallr with Claude in a browser; his words are in quotes).

### SM-55 — "Potential assists" as a stat, answered on databallr
**In short:** "Potential assists" can be picked as the stat, and the question then opens the player's last games on databallr, where every game has its potential assists.
**Batch:** B
**Why (owner, 2027-01-02: "can the potential assists become a question on statmuse builder"; owner, 2027-01-02, Claude chat, after a night of reading databallr and other sites in a browser: "yeah we gotta incorporate this fucking thing as much as possible", then of the list of links: "im cool with the list u made write it up"):** StatMuse does not know potential assists. databallr's Last X Games shows a player's last 5 games against his earlier ones, and under it a game log with potential assists, touches and time on the ball for every game of the season. Read in a browser: `https://databallr.com/last-games/1628973/jalen-brunson`.
**What:**
1. Player mode: the stat chips gain "Potential assists". It is picked alone: picking it unpicks the other stats, and picking another stat unpicks it.
2. While it is picked the main button reads "Open on databallr ↗" and opens `https://databallr.com/last-games/<NBA player id>/<first-last>` in a new tab. The question's line reads "<player> potential assists, game by game (databallr)".
3. databallr cannot take the rest of the question (`?games=10` was tried and ignored; it has no opponent, With, Without or back-to-back filter for this). So while it is picked every other filter is greyed out, and one line under the question says: "databallr opens on his last 5 games. Type another number there. The list under it has every game and who it was against." Unpick the stat and every filter is as it was.
4. A player whose NBA id is not known: the button opens `https://databallr.com/last-games` and its hover says "pick the player there".
5. Not offered in Team leaders mode.
6. The "NBA.com · Potential assists" button (SM-8) stays.
**Tests:** unit: the address of a player; the greyed filters come back unchanged; the stat is never picked with another. e2e (desktop and phone): pick it, the button's text and address. One `@live` test.
**Estimate:** build ~45 min · suite ~5 min

### SM-56 — "Other sites": databallr's with and without
**In short:** "Other sites" gains two databallr chips: a player's numbers with and without a teammate, and a team's lineups with and without its players.
**Batch:** B
**Why (owner, 2027-01-02, Claude chat, after a night of reading databallr and other sites in a browser: "yeah we gotta incorporate this fucking thing as much as possible", then of the list of links: "im cool with the list u made write it up"; in chat: "that corner is really really connected with my corner"):** StatMuse's "without" counts only the games a teammate missed. databallr counts every minute the two were not on the floor together, so the sample is bigger and it works when nobody missed a game.
**What:**
1. Player mode: a chip "databallr · with / without". With exactly one player in Without or With: `https://databallr.com/StatLineShift/<TEAM>/<year>/<year>/<player id>,<that player's id>/regular` (the season picked, by its end year; this season when none is). Hover: "His numbers with and without <name>, by minutes together". With none picked: the same address with his id alone, hover "pick a teammate there". With more than one: only a pair's address was read; step 1 reads in a browser whether more ids can follow with commas (the page takes up to four teammates), and if that is not sure the first one is used and the hover says "add the others there".
2. A team picked (Team leaders mode, or a team in the Player box): a chip "databallr · WOWY" to `https://databallr.com/wowy?team=<TEAM>&from=<year>&to=<year>`. Hover: "This team with and without any of its players. Pick them there."
3. A player or team whose id or code is not sure: the tool itself (`/StatLineShift`, `/wowy`) and the hover says "pick the player there".
4. They follow SM-51's row: names on the chips, words in the hover.
**Tests:** unit: each address (one teammate, none, a team, an unknown player).
**Estimate:** build ~30 min · suite ~5 min


### SM-57 — "Other sites": the player on nbarapm
**In short:** "Other sites" gains a "nbarapm" chip that opens the player's impact page: how much he moves the score per 100 possessions, on offense and defense, now and over his career.
**Batch:** B
**Why (owner, 2027-01-02, Claude chat, of nbarapm.com, a site of databallr's makers: "see if theres something worth adding from this one too", then to the one chip proposed and a check in a browser first: "yeah please double check"):** every other link recorded that night answers a betting question about a game. This one answers "how good is he", which no other site in the row does in one page: RAPM now and by 1 to 5 year windows, DARKO, his peaks, and tabs for on/off by season, playtypes, passing, defense and contract value. Free, no account.
**Read in a browser (2027-01-02, Claude chat):** `https://nbarapm.com/player/Nikola_Jokic` loads whole, numbers included. A tab (on/off was clicked) does not change the address, so a link can only open the first tab. Names in the address are the site's own and cannot be worked out from a player's name:
- No accents: `Nikola_Jokic` works, `Nikola_Jokić` is "404".
- Initials have periods: `O.G._Anunoby`, `P.J._Washington`, `T.J._McConnell`, `A.J._Green` (but `KZ_Okpala`, `TyTy_Washington_Jr.`). Apostrophes and hyphens stay: `De'Aaron_Fox`, `Shai_Gilgeous-Alexander`.
- Some players have no first name in theirs: `Hardaway_Jr.` (Tim Hardaway Jr.), `Butler_III` (Jimmy Butler).
- **A wrong name does not fail, it opens another player.** `Jaren_Jackson_Jr.` and `Jackson_Jr.` both opened Andre Jackson Jr. `Jaren_Jackson` opened a page with no numbers (+0.0, #0). So a guessed address can show the wrong man with no warning. Jaren Jackson Jr.'s own address was not found.
**What:**
1. Step 1, before any code: read the site's list, `https://nbarapm.com/players` (3,031 names, each with its address), and keep a table of NBA player → that address in the repo. A player is matched only when his full name equals one name on that list (accents dropped, periods and case ignored) and only one name matches. Surname-only entries such as `Hardaway_Jr.` are matched by hand for players of this season and written in the table with a note; any not sure is left out.
2. Player mode, "Other sites": a chip "nbarapm" to `https://nbarapm.com/player/<address from the table>`. Hover: "How much he moves the score: RAPM, on/off, playtypes".
3. A player not in the table: the chip opens `https://nbarapm.com/players` and its hover says "pick the player there". Never build an address from his name.
4. Not in Team leaders mode and not for a team: the site has no team pages.
5. It follows SM-51's row: the name on the chip, words in the hover.
**Tests:** unit: a matched player's address (Jokic, Fox, Anunoby); a player not in the table gets the list page; Jaren Jackson Jr. never gets Andre Jackson Jr.'s address. One `@live` test: Jokic's address answers with his name in the title.
**Estimate:** build ~40 min · suite ~5 min

From Claude chat, 2027-01-02 (a deep dive on PBP Stats, pbpstats.com, read in a browser; the owner's words are in quotes).

### SM-58 — "Other sites": PBP Stats with and without, for every name picked
**In short:** "Other sites" gains a "PBP Stats · with / without" chip that opens the team's numbers for the minutes with and without every player in the With and Without boxes.
**Batch:** B
**Why (owner, 2027-01-02, Claude chat, of PBP Stats: "so what could we introduce via links or stuff that could be replaced completely by this", then "sure" to the two link chips proposed, then "write the stuff for this one up"):** SM-56's databallr chip is sure only for one teammate. PBP Stats (https://www.pbpstats.com, free, no login) takes several players on and off the floor in one address, and leaves garbage-time filters one click away on its page.
**Read in a browser (2027-01-02, Claude chat):**
- In the owner's Chrome this address opened with team, season and filter filled in and the full table of players: `https://www.pbpstats.com/wowy/nba?0Exactly0OnFloor=1628973&TeamId=1610612752&Season=2026-27&SeasonType=Regular%20Season&Type=Player` (Knicks, minutes with Brunson off the floor: Towns 348 min, +42). Ids are the NBA's, for players and teams. A season is written `2026-27`. `Type=Team` gives the team's one line.
- A filter is `<n>Exactly<k>OnFloor=<ids with commas>`: filter number n (from 0), exactly k of these players on the floor. Read on its data feed (api.pbpstats.com, same words): `0Exactly0OnFloor=1628973,1626157` = neither on (115 min); `0Exactly0OnFloor=1628973&1Exactly1OnFloor=1626157` = Brunson off and Towns on (348 min).
- Not read: the page itself opening with two ids in one filter or with two filters (only the feed was read for those), and k above 1.
**What:**
1. Step 1, before any code, in a browser: open the page with two ids in one filter, with two filters, and with `1Exactly2OnFloor=<two ids>`; write here what each shows. Build only the shapes that open filled in. Never guess an address.
2. Player mode, with at least one name in Without or With: a chip "PBP Stats · with / without" in "Other sites". Its address: the player's team and the season picked (this season when none is), `Type=Player`; filter 0 = exactly 0 of the Without names on the floor; the next filter = all of the With names on the floor (k = how many there are). Hover: "Each <team> player in the minutes without <names> (and with <names>). Find his row."
3. Team leaders mode with a team and a name in Without or With: the same chip and address. Hover: "Each <team> player in the minutes without <names>."
4. No name in With or Without: no chip. A player or team whose NBA id is not sure: the chip opens `https://www.pbpstats.com/wowy/nba` and its hover says "pick the team and players there".
5. The rest of the question (opponent, last N games, back-to-back, home or away) is not carried: no address for those was read. The hover ends with "Other filters: set them there."
6. It follows SM-51's row: the name on the chip, words in the hover.
**Tests:** unit: each address (one Without, two Without, one With plus one Without, Team leaders, unknown id, no names = no chip).
**Estimate:** build ~30 min · suite ~5 min

From Claude chat, 2027-01-02 (a deep dive on Cleaning the Glass, cleaningtheglass.com, read in a browser; the owner's words are in quotes).

### SM-59 — "Other sites": the player on Cleaning the Glass
**In short:** "Other sites" gains a "Cleaning the Glass" chip that opens the player's on/off page: how his team does with him on the floor and off it, season by season.
**Batch:** C
**Why (owner, 2027-01-02, Claude chat, the deep dive on Cleaning the Glass; to the five free links proposed: "add all these in"):** Cleaning the Glass (https://cleaningtheglass.com, by Ben Falk, who worked for the Sixers and the Blazers) takes garbage time and end-of-quarter heaves out of every number and puts a percentile beside each. It costs $5 a month or $50 a year, but every page shows its first table free and locks the rest. A player's on/off page is the free part no other chip in the row has in this form: by season, the team's points per possession and four factors with him on and off, garbage time left out, each with a percentile.
**Read in a browser (2027-01-02, Claude chat, the owner's Chrome, logged out; pages were loaded and read as text, not looked at):** `https://cleaningtheglass.com/stats/player/2631` answered "Jamal Murray" and `/stats/player/2631/onoff` his on/off table (efficiency and four factors by season, free; the shooting and play-context versions are for subscribers). The number is the site's own, not the NBA's. The site's search box loads `https://cleaningtheglass.com/stats/ajax/player-autocomplete-list`: JSON, no key, 2,627 entries (2,597 players and the 30 teams), each with `id`, `type` ("player" or "team"), `label` and `value` (the name), `age`, `height`. Names have no accents ("Nikola Jokic", id 1883). Seven names are there twice: Chris Johnson, Chris Wright, Jameer Nelson, Marcus Williams, Mike James, Steven Smith, Tony Mitchell. Not read: whether that list answers a script outside a browser.
**What:**
1. Step 1, before any code: a script (beside the other `scripts/sync-*.mjs`) reads that list once and keeps a table of NBA player → the site's number in the repo. A player is matched only when his full name equals one name on the list (accents dropped, periods and case ignored) and only one name matches. A name that is there twice is matched only when the list's `age` settles which one he is; any not sure is left out. Run by hand, never on every build, and never faster than one request every 5 seconds (the site's robots.txt asks for that delay).
2. Player mode, "Other sites": a chip "Cleaning the Glass" to `https://cleaningtheglass.com/stats/player/<number from the table>/onoff`. Hover: "His team with him on the floor and off it, garbage time left out. The first table is free."
3. A player not in the table: the chip opens `https://cleaningtheglass.com/stats` and its hover says "search the player there". Never build an address from his name or his NBA id.
4. A link only: nothing of the site is drawn or read by the app while it is used.
5. It follows SM-51's row: the name on the chip, words in the hover.
**Chosen in Claude chat, not yet confirmed by the owner:** the chip opens the on/off page, not the player's first page (season-by-season usage and passing, also free).
**If step 1 fails:** if the list does not answer the script in step 1, do not copy ids by hand: write `Blocked:` here with the question "the player list only answers a browser; should Claude chat read it in Chrome and commit the table?" and build SM-60 alone.
**Tests:** unit: a matched player's address (Murray 2631, Jokic 1883); a player not in the table gets the stats page; a name that is there twice and not settled gets the stats page. One `@live` test: Murray's address answers with his name in the title.
**Estimate:** build ~40 min · suite ~5 min

### SM-60 — "Other sites": the team on Cleaning the Glass
**In short:** With a team picked, "Other sites" gains a "Cleaning the Glass" chip that opens the team's page: its offense and defense season by season, garbage time left out.
**Batch:** C
**Why (owner, 2027-01-02, Claude chat, the deep dive on Cleaning the Glass: "add all these in"; Claude chat called this one marginal):** the team's page gives, free, its point differential, expected wins and four factors on offense and defense for every season, each with its rank.
**Read in a browser (2027-01-02, Claude chat, the owner's Chrome, logged out; pages were loaded and read as text, not looked at):** `https://cleaningtheglass.com/stats/team/27/team` answered San Antonio's table of every season (free; shooting by location and play context are for subscribers). The site's own team numbers, read off `https://cleaningtheglass.com/stats/teams` (its 30 links, by team name; the pairing with the three-letter codes is Claude chat's): ATL 1, BOS 2, BKN 3, CHA 4, CHI 5, CLE 6, DAL 7, DEN 8, DET 9, GSW 10, HOU 11, IND 12, LAC 13, LAL 14, MEM 15, MIA 16, MIL 17, MIN 18, NOP 19, NYK 20, OKC 21, ORL 22, PHI 23, PHX 24, POR 25, SAC 26, SAS 27, TOR 28, UTA 29, WAS 30. `/stats/team/27` answered "San Antonio" and `/stats/team/8/lineups` answered "Denver"; the other 28 were not opened.
**What:**
1. A team picked (Team leaders mode, or a team in the Player box, as in SM-56): a chip "Cleaning the Glass" to `https://cleaningtheglass.com/stats/team/<number>/team`, from the list above.
2. Hover: "<Team>'s offense and defense by season, garbage time left out. The first table is free."
3. A team with no number in the list: `https://cleaningtheglass.com/stats/teams`, hover "pick the team there".
4. It follows SM-51's row.
**Tests:** unit: the link of a team in the list (SAS 27, DEN 8) and of one not in it.
**Estimate:** build ~15 min · suite ~5 min

From Claude chat, 2027-01-02 (a deep dive on DARKO, darko.app, read in a browser; the owner's words are in quotes).

### SM-61 — "Other sites": the player on DARKO
**In short:** "Other sites" gains a "DARKO" chip that opens the player's page on DARKO: how good it thinks he is right now, the stat line it expects from him, and the players most like him.
**Batch:** C
**Why (owner, 2027-01-02, Claude chat, the deep dive on DARKO; to the two links Claude chat said it would build: "im fine with whatever u suggest here"):** DARKO (https://www.darko.app, by @kmedved, free, no account) is a projection system: DPM is its forecast of the points per 100 possessions a player adds in his next game, updated every day. A player's page has what no other chip in the row has: a projected box score (per 100 possessions and per game at his projected minutes), the ten most similar player-seasons at his age with what happened to them next, the ten current players most like him, every season since 1996-97, and his contract against what DARKO thinks he is worth. The nbarapm page (SM-57) shows his DARKO number only.
**Read in a browser (2027-01-02, Claude chat, the owner's Chrome, logged out):** `https://www.darko.app/player/203999` answered "Nikola Jokic" with all of the above and no lock; `/player/1641705` answered Victor Wembanyama. The number is the NBA's own player id, so no table of the site's names is needed. `https://www.darko.app/?q=Jokic` opened the site's leaderboard narrowed to him. The page's sections (Career, Percentiles, Box score, Comps & futures, Season by season, Contract & longevity) are on one page; an address that opens on one section was not read.
**What:**
1. Player mode, "Other sites": a chip "DARKO" to `https://www.darko.app/player/<NBA player id>`. Hover: "How good DARKO thinks he is now, the stat line it expects, and players like him."
2. The id is the NBA's, the same one SM-53's databallr chips use: take it from wherever that item takes it, never from his name.
3. A player with no NBA id known: the chip opens `https://www.darko.app/?q=<his surname, no accents>` and its hover says "pick the player there".
4. Not in Team leaders mode and not for a team (the team's page is idea I-12).
5. A link only: nothing of the site is drawn or read by the app.
6. It follows SM-51's row: the name on the chip, words in the hover.
**If the app has no NBA player ids when this is built:** do not make a table by hand: write `Blocked: waits for statmuse-builder SM-53` here.
**Tests:** unit: a player's address (Jokic 203999); a player with no id gets the leaderboard search. One `@live` test: Jokic's address answers with his name in the title.
**Estimate:** build ~20 min · suite ~5 min
