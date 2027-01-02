# Built — statmuse-builder

Shipped work only, newest first. Planned work is in `FEATURE_BACKLOG.md`, never here.
Entries dated before 2026-11-16 were backfilled from the git commit messages (data, docs, test-only, merge and
spec commits left out). New entries name their backlog ID (see CLAUDE.md, "Feature backlog, built list and ideas").

## 2027-01-02
- Phone: the buttons under the question stay on two lines on every phone (v0.67.1)
  They sit a little closer together, so a phone with wider letters does not push one to a third line.
- SM-54 — "Other sites": the league's transactions (v0.67.0)
  A new button, "Transactions", opens Spotrac's list of every trade and signing in the league that is done, newest first.
- SM-53 — databallr in "Other sites" (v0.66.0)
  Two new buttons for a player: "databallr" opens his percentiles, and "databallr · last games" opens his last 5 games against his season.
- SM-52 — The player's box in short lines (v0.65.0)
  Every row of the box is one short line, like "DAL 2018-24 → LAL 2025- (traded Feb 2025)", and the box is less than half as tall; rest the mouse on a row to read it in whole sentences.
- SM-51 — The header in two zones (v0.64.0)
  The question and its buttons are on the left and the player's card (photo, number, team, age, pay, four numbers) on the right; the other sites are one row of names, and "+3" opens the ones that do not fit.

## 2027-01-01
- SM-50 — Narrow windows and split screen (v0.63.0)
  In half a window the filters sit closer to the question and nothing is cut or on top of anything; the Pinned list no longer lies over Recent there.

### Internal
- Tests read a player's pay from the synced data, so a new contract in the daily update no longer fails them

## 2026-12-31
- SM-49 — Draft link: ESPN's page of that draft (v0.62.0)
  The draft part of a player's line opens ESPN's list of that year's picks; his box adds a smaller link, "career stats of this class", to Basketball-Reference.
- SM-48 — Player header: does he have kids (v0.61.0)
  A player's box (hover his line, or press ⓘ) has a Kids row: click "yes", "no" or "?" once and it stays; "search" looks it up on Google.

## 2026-12-30
- SM-47 — The data updates itself once a day (v0.60.0)
  Every morning the app reads ESPN again, so a traded player shows his new team by himself; his box says "Data from 30 Dec", and data that looks wrong is never saved.
- SM-46 — A team's links: payroll and the apron, draft picks, depth chart, trades (v0.59.0)
  Under a team's line, "Payroll & cap" opens its page on Salary Swish (the apron is at the top), "Draft picks" lists its picks with their protections in words, and "Depth chart" and "Trades" open those pages.
- SM-45 — A team gets its own line: record, place and coach (v0.58.0)
  Pick a team and a line says its record, its place in the East or West and its coach; the hover (or the ⓘ button) adds home and away, the last 10, the streak, the owner, the general manager and the arena.
- Other sites: the ESPN button no longer grows while a player loads (v0.57.1)
  It says "Home, away, wins" from the start, so the Trades button does not jump to the next line.
- SM-44 — A "Trades" button in Other sites (v0.57.0)
  A player gets "Basketball-Reference · Trades", which opens every trade and signing of his; a team does not have it.
- SM-43 — Salary: years left on the line, and a click to the whole contract (v0.56.0)
  The player's line says "$40.8M · 4 more yrs", and a click on it opens his whole contract on Salary Swish (Spotrac turns our browser away); the Salary Swish button now finds the 40 players it missed, like Shai Gilgeous-Alexander.

### Internal
- Live tests: a file still loading when a test ends no longer stops the run

## 2026-12-29
- SM-42 — One file of the players for the owner's other apps (v0.55.1)
  Nothing changes on screen: every player's face, number, team and background is now also in `data/players.json`, for BetTracker to read.
- SM-41 — Birthday, season numbers and shooting on the player's line (v0.55.0)
  After his age the line says when he was born, and under it are his minutes, points, rebounds, assists, shooting and games this season, read from ESPN when you pick him; the ⓘ box says them in whole words.

### Internal
- Two tests brought in line with the new player line: one allows a phone four rows (it failed on GitHub only), one expects the birthday on the live site

## 2026-12-24
- SM-39 — "Other sites": a PropsMadness button for the player (v0.54.0)
  With a player picked, "PropsMadness · Props research" opens his page there; for a team, the league, or a name with an accent, apostrophe, dot or Jr./III it opens tonight's board.
- SM-38 — "Other sites": a Radar NBA button (v0.53.0)
  With a player picked, "Radar NBA · Live stat tracker" opens the live tracker in a new tab; you pick the player there.

## 2026-12-23

### Internal
- Full checks that wait stand in line, first come first served; a session the build runner started goes first (`scripts/full-check.mjs`, backlogkit BL-77)
- Only one full check runs on the PC at a time: a second one waits its turn (`scripts/full-check.mjs`, backlogkit BL-76)

## 2026-12-22
- SM-37 — Without on the left, With on the right (v0.52.0)
  The Without box now comes first, in Player and in Team leaders (on a phone it is the upper one), and Tab goes from Without to With.

### Internal
- Saving the backlog, ideas and reports no longer uses up one of Vercel's 100 deployments a day (backlogkit BL-74, v0.51.1)
  Checked live: the push with this change made exactly one deployment; this line was then saved in a push of its own, to check that it makes none.

## 2026-12-20
- SM-36 — Without (and With) in Team leaders (v0.51.0)
  Pick a team in Team leaders and the With and Without boxes are there, so you can ask "Grizzlies points leaders without Ty Jerome last 5 games"; League (NBA) does not have them.
- SM-35 — The first box is ready to type in as soon as the site opens (v0.50.0)
  On a computer the cursor is already in the Player box (or the Team box in Team leaders), so you can type right away; on a phone nothing changes.

### Internal
- Waiting for the live site after a push now checks every 30 seconds, not every 5, to save Vercel requests

## 2026-12-18
- SM-34 — Recent: a "View more" button and a page with every past search (v0.49.0)
  Under Recent, "View more" opens a History page with your last 300 searches (and your pinned ones), newest first, by day, with a box to find one and the same star, ✕ and Edit buttons.
- SM-32 — Player card: a link to the full details of every trade and signing (v0.48.0)
  Under the TEAMS line in the ⓘ box, "Every trade and signing, in full ↗" opens his Basketball-Reference page right at Transactions: each trade, signing and waiver, with who went where.
- SM-33 — Player card: his stats against his hometown team, one click (v0.47.0)
  When he is from a place within 100 km of an NBA arena (US or Canada), the FROM line in the ⓘ box gets "His stats vs the Rockets ↗" (one link per team that close), which asks StatMuse.
- SM-31 — Player card: a "Teams" line, every team he played for and how he got there (v0.46.0)
  The ⓘ box now lists each NBA team he played for, oldest first, with the years and how he got there (drafted, traded, signed, claimed off waivers), or a dash when the sources don't say.
- SM-29 — Salary: the whole contract, on Salary Swish (v0.45.0)
  A player now gets a "Salary Swish · Pay" button last in Other sites: it opens his page there with every contract, each season's pay, option years and when he can sign with any team.

## 2026-12-17
- SM-30 — Swap also works on the With player (v0.44.0)
  With one player in With, a button like "⇄ Ja Morant with Deni Avdija" puts him first; the Vs swap now names its players the same way, and on a phone (or when both would not fit) one "⇄ Swap" button opens the choices.
- SM-28 — "Other sites": a Hoops Junkie link (v0.43.0)
  A Hoops Junkie button now sits right after Hoop Rotations: a player opens his own page, a team opens the team page, the league opens today's games.
- SM-27 — Opponent row: spacing fixed (v0.42.1)
  The "?" after Opponent no longer touches its box, and every box in a column now starts on the same line.
- SM-26 — Player line: age and which NBA year he is in, and the line redone to fit it all (v0.42.0)
  The line now reads team, age, NBA year ("Rookie", "4th year"), pay, then draft, college and country; on a computer it stays on one line by dropping what the ⓘ box already says.
- SM-24 — Player line: his team now and his salary (v0.41.0)
  After the team, the line shows the player's pay this season, short ("$16.9M"); the hover and the "i" box say it in full, with the season his deal ends.

### Internal
- Backlog: SM-29 blocked, no free source for the whole contract
- Tests: the league view's first site button, and a phone test that read links before they loaded
- Live test: the Wembanyama line from ESPN now includes his pay (SM-24)

## 2026-12-16
- Phone: Share, Clear all and Swap players fit on one line again (v0.40.1)
  On some phones the three buttons under Ask broke onto an extra line; now they keep two lines.
- SM-25 — Team leaders with "League (NBA)": the NBA logo in the question box (v0.40.0)
  When League (NBA) is picked in Team leaders, the NBA logo shows at the top right of "Your question", where a team's logo shows.
- Player line: his team now, first half of SM-24 (v0.39.0)
  The line under the buttons now starts with the player's team logo and code (like "SAS"); a click shows that team's leaders. The salary half waits for the owner (see SM-24 in the backlog).
- SM-23 — Several players in With and Without, several teams in Opponent (v0.38.0)
  The With, Without and Opponent boxes each take up to 3 names, shown as little tags with an ✕ each, and the question reads "without Luka Doncic and Kyrie Irving" or "vs Celtics, Knicks and Warriors".

### Internal
- Live-only test of the player line updated for the team part (SM-24)
- CI green again: the phone test of the action rows failed on Linux since 2026-12-10 (fonts render a little wider there); a new test checks the rows keep room to spare

## 2026-12-13
- SM-21 — The player's photo and shirt number in the question box (v0.37.0)
  When you pick a player, his photo and shirt number (like "#22") show in the top-right corner of "Your question"; for Team leaders it is the team's logo. Photos and numbers come from ESPN (owner's choice, 2026-12-13).

## 2026-12-12
- SM-20 — "With" a teammate, next to "Without" (v0.36.0)
  A new "With" box asks for a player's (or team's) numbers only in the games a teammate played, like "Jamal Murray stats with Nikola Jokic this season"; it can be used together with "Without".
- SM-12 — "Put on whiteboard": send the question to the gauntlet as a live stat card (v0.35.0)
  A new "Put on whiteboard" button copies a player's last games (Last 5, 10, 20 or your own number, against one team or any) so one paste on the gauntlet's whiteboard makes the live table; for other questions, like "This season" or a quarter, it is greyed out and says "The whiteboard card can't show this one yet."

## 2026-12-10
- SM-19 — Phone keyboard: names typed the easy way (v0.34.0)
  When you type a name on a phone, the keyboard starts each word with a capital, leaves names alone instead of autocorrecting them, and its Enter key says "Done".
- SM-18 — Phone: Recent and Pinned one tap away (v0.33.0)
  On a phone a "Recent" button in the top bar takes you straight down to your Recent list, once you have saved questions.
- SM-17 — Install on the phone's home screen as an app (v0.32.0)
  On Android, "Add to Home screen" now gives a real StatMuse Builder app icon that opens full screen, without the browser's bars.
- SM-16 — Phone: no link text above the Ask button (v0.31.0)
  On a phone the long statmuse.com address under your question is gone, since the Ask button right under it opens that same address.
- SM-15 — Phone: one Share button, one row of actions (v0.30.0)
  On a phone one Share button opens the phone's share menu with your question and its link, and Ask has its own line with the other buttons in one row under it.
- SM-14 — Phone: bio and "Other sites" take far less room (v0.29.0)
  On a phone the player's draft, college and hometown sit side by side split by dots, and the "Other sites" buttons show just the site's name, two per row.
- SM-13 — Phone: filters first, Ask always at the bottom (v0.28.0)
  On a phone the Player box and the filters come first, and a slim bar at the bottom always shows your question and the Ask StatMuse button.
- SM-10 — The player suggestions open under the box, never over it (v0.27.1)
  The list of names always opens right under the box you type in, so you can still see what you typed; with little room it gets shorter and scrolls.

### Internal
- Batch C closeout: the desktop test at 375px presses the card's Ask (the Ask bar has one too); PROJECT.md updated.

## 2026-12-04
- Season highs for players and teams (v0.27.0)
  A fourth "How" choice, "Season highs", asks for the one best game this season ("LeBron James most points in a game this season"), or last season with one tap; on a phone the four choices sit in two rows.

## 2026-12-03
- The "Best game" choice is now called "Career highs" (v0.26.1)
  Same questions as before; only the button's name changed.
- Best game: career highs for players and teams (v0.26.0)
  A third "How" choice, "Best game", asks StatMuse for the one game with the most of a stat ("LeBron James most points in a game"); add a period for a season high, and it works for a team typed in the Player box.

## 2026-12-01
- SM-8 — Potential assists link (NBA.com passing) (v0.25.0)
  A new "NBA.com · Potential assists" button under "Other sites" opens NBA.com's passing table for the player's team (or the team, or the league), with the filters it understands.
### Internal
- Player list and bios re-synced from ESPN (531 players); bios now hold each player's team

## 2026-11-24
- SM-7 — Hoop Rotations link moves to the "Other sites" row, first and highlighted (v0.24.0)
  The rotations link is now the first button under "Other sites", with "Hoop Rotations" in orange; it is gone from the row of Copy / Clear buttons.
### Internal
- test: the @live rotationkit check accepts its new path addresses (`/player/PHI/…`, no `#`), which made it time out
- docs: new "Blocked" rule in CLAUDE.md: a Blocked line that only waits for other items unblocks itself at the next build; a question needs a "?" and still waits for the owner

## 2026-11-20
- Back / forward arrows removed from the header (v0.23.0)
  The top line is now just Player · Team leaders and the gear; the browser's own back and forward buttons still step through the pages.
- Header is one line: the breadcrumb and "Go anywhere" search are gone (v0.22.0)
  The top of the page is now a single short line: back / forward, Player · Team leaders, and the gear.
- SM-5 — Links to other stats sites, not only StatMuse (v0.21.0)
  Under the question, an "Other sites" row opens the same player, team or league on ESPN (every split, or every game, in one table), Basketball-Reference (the whole career, a team's season, the league leaders) and CraftedNBA (shot chart and skill ratings).
- SM-4 — Draft, college and hometown next to Rotations (v0.20.0)
  With a player picked, a short line beside "Rotations ↗" shows where he was drafted, his college and where he is from ("Draft 2023, pick 1 (SAS) · No US college · France"), with links to that whole draft and to his college team; hover it (or tap the ⓘ) for the full details.
- SM-6 — Shared layout: pinned header menu, chips instead of dropdowns (v0.19.0)
  A header that stays at the top (back / forward, a breadcrumb whose parts jump to their neighbours, "Go anywhere" search on Ctrl+K, the gear) with the two places under it (Player · Team leaders); every choice is now in the address bar, so a reload or a shared link shows the same screen.

### Internal
- Tests now say so when the site does not serve one of its files (stylesheet, script), and the live run retries a failed test once (v0.23.1)
- Live test run is now a small set (13 tests, about a minute, no prompt): pausing Vercel's protection needs the Pro plan (v0.21.0)

## 2026-11-18
- SM-3 — Back-to-back preset (v0.18.0)
  A "Back-to-back: 2nd night" chip adds "on the second night of a back to back" to any question; 1st night is left out (StatMuse misreads it).
- SM-1 — Phone-usable site (v0.17.0)
  On a phone the info tooltips (version, "Pinned is full") open on a tap, and dropdowns stay above the keyboard.
- Pinned searches in the empty box; dropdowns float over the page; player list re-synced (v0.16.0)
  Pinned searches show first in an empty Player or Team box, and the Opponent dropdown no longer stretches the column.

### Internal
- Live e2e runs pause Vercel's DDoS mitigation (you confirm) and resume it after (v0.18.1)

## 2026-11-15
- Swap players button; teams in the Player box (v0.15.0)
- Rotations button: open the player or team on rotationkit (v0.14.0)

## 2026-11-12
- Pressed chips and switches are an orange tint with an accent edge (v0.13.0)
- Game by game offers everything averages does (v0.12.0)
- Default selections: choose which buttons start pressed (v0.11.0)
- The page never scrolls: columns scroll inside themselves (v0.10.0)
- Full-width layout and bigger click targets (v0.9.0)
- Version badge, /version.json and a CI version check (v0.8.0)
- Team leaders mode, game by game view, pins, recents in the box (v0.7.0)

## 2026-10-18
- Stat chips: 3PM replaces 2PA (v0.6.1)
- Stat chips: FGA, FGM, 3PA, 2PA replace PRA, 3PM, steals, blocks (v0.6.0)

## 2026-10-17
- Without box for "without <teammate>" questions (v0.5.0)
- Vs player box for player matchups (v0.4.0)
- Opponent: dropdown you can type into to narrow teams (v0.3.0)
- Sync player suggestions to 2026-27 rosters (v0.2.0)
- Dark theme by default; light only via data-theme="light" (v0.1.1)
- Add README
- StatMuse Builder v0.1.0: port the reference build to Vite + React
