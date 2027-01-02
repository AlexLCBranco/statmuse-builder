# StatMuse Builder — project summary

_Last updated: 2027-01-02, v0.67.0_

## What it is

A one-page web tool that builds an NBA stat question ("Jayson Tatum points in
the 4th quarter vs Lakers in wins", "Celtics points leaders in wins last 10
games", "LeBron James game log last 5 games") and opens it on StatMuse
(`https://www.statmuse.com/nba/ask/<slug>`). It improves on
stat-muse-helper.vercel.app with more filters, autocomplete, a live preview of
the exact question and URL, copy buttons, and Recent / Pinned lists.

- Production: https://statmuse-builder.vercel.app
- Repo: https://github.com/AlexLCBranco/statmuse-builder (public). Every push
  to `main` deploys on Vercel.

## What it's not

Not part of the gauntlet and not a stone. A small standalone app. No backend,
no accounts, no StatMuse API: it only builds links. It does not check
StatMuse's answer. The only outside data is each roster player's background
(draft, college, birthplace), his shirt number and photo id, and page
addresses on other sites, synced from ESPN into the build by scripts; the
photos and team logos load from ESPN's image server. Also synced: how he got
to each team (NBA.com's player movement list, SM-31) and where his hometown
is on the map (Open-Meteo's place lookup, SM-33), and each roster
player's Basketball-Reference id (SM-32).

## Stack

Vite, React 19, TypeScript (strict), CSS Modules + design tokens
(`src/styles/tokens.css`), Vitest (unit), Playwright (e2e), oxlint. No state
library. Fonts: Barlow Condensed, IBM Plex Sans/Mono (Google Fonts).

Layers: `app -> features -> lib -> domain -> styles`

- `domain/` — pure logic with unit tests:
  - `query.ts` — the `QueryState`, the question builder for all three kinds
    of question, mode switch, per-row reset, clear all, the filter warning
  - `availability.ts` — **what each mode offers** (which filters, stat chips
    and periods). This is where a StatMuse check result becomes a rule; to
    offer or hide something, change it here
  - `recent.ts` — Recent list, pins, recent players/teams, reading saved data.
    SM-34: keeps the last 300 searches (`MAX_KEPT`), each with the time
    it was asked (`at`, none on saves before v0.49); Recent shows the
    newest 12 (`MAX_RECENT`)
  - `history.ts` (SM-34) — the History page: Recent and Pinned in one
    list by time, grouped by day ("Today", "Yesterday", "Mon 14 Dec",
    "Earlier" for undated saves), the filter (every word, any case, no
    accents), the count line, its address `#history`
  - `defaults.ts` — default selections: what is saved, checking saved data,
    the starting query
  - `hoopsjunkie.ts` — the Hoops Junkie button (SM-28, second in Other
    sites): /player/<slug> for a roster player, /team/<code> for a team,
    the home page (today's games) for the league or an off-roster name.
    Its pages were found by web search: its bot check turns scripts away
  - `salaryswish.ts` — the Salary Swish button (SM-29, last in Other
    sites): a roster player's whole-career pay page,
    /players/<first-last> ("Jr." joined: jaren-jacksonjr). Player only.
    Its pages were found by web search: it turns scripts away. Not
    HoopsHype (SM-40, tried 2026-12-25): its pages need its own player
    number (404 without), and DuckDuckGo's first-result jump opened the
    wrong player for Wembanyama
  - `radarnba.ts` — the Radar NBA button (SM-38): a roster player only,
    always the site's front page (it has no address per player)
  - `propsmadness.ts` — the PropsMadness button (SM-39, right after Hoops
    Junkie, then Radar NBA): /nba/players/<slug> for a roster player with a
    plain name (486 of 531). Its board linked no name with an accent,
    apostrophe, dot or suffix on 2026-12-24, so those players, teams, the
    league and off-roster names open the board (/nba/props). At his own screen (1900x870) the whole
    page must fit with nothing to scroll (`e2e/sites.spec.ts`)
  - `databallr.ts` + `data/nbaIds.ts` (SM-53) — databallr's two buttons: his
    Dashboard (/dashboard/<first-last>/<NBA id>) and Last X Games
    (/last-games/<NBA id>/<first-last>, always his last 5), both read in a
    browser on 2027-01-02. The ids come from NBA.com's player list
    (`npm run sync:nba-ids`, by hand, 525 of 528); without one the tool
    itself opens and the hover says to pick him there
  - `rotations.ts` — the Hoop Rotations button (first in Other sites):
    rotationkit link for the player or team, the site's placeholder name
    (`ROTATIONS_SITE_NAME`), and the 30 NBA tricodes
  - `subjectSearch.ts` — Player box suggestions: players and teams in one
    ranked list
  - `slug.ts`, `playerSearch.ts`, `teamSearch.ts`, `options.ts` (chips, teams)
  - `url.ts` — the screen in the address bar: `QueryState` to `?a=b` and back
  - `nav.ts` — the header's rules: the places and the tab title
  - `bio.ts` — what the player's card and its box say (SM-51, SM-52): who gets
    a card (`bioPlayer`), his team now, whose click shows that team's leaders
    (`bioTeam`), his pay (`bioSalary`, from `data/salaries.ts`, ESPN), his age
    and NBA year (`bioAgeYear`), and the box's rows, each one short line with
    the whole sentence as its hover (`bioRows`)
  - `teamInfo.ts` + `data/teamInfo.ts` (SM-45) — a team's line (`bio/TeamLine`):
    record, place, coach, and in the box home / away / last 10 / streak,
    owner, general manager, arena. `npm run sync:team-info` (ESPN; the arena
    is where most home games are, ESPN's own team record has old ones;
    `teamInfoSync.ts` reads the answers and refuses half ones). The
    numbers are from the last daily update (SM-47). Owner and manager:
    `data/teamPeople.ts`, by hand, with the date checked; 11 teams have no
    manager there (no such job title, empty, or unclear)
  - `teamLinks.ts` (SM-46) — the links under a team's line: Salary Swish
    (payroll with both aprons at the top; trades), Pro Sports Transactions
    (draft picks with protections in words), ESPN (depth chart). All opened
    for the 30 teams on 2026-12-30. Spotrac, RealGM and Fanspo turn our
    browser away, so there is no Apron link of its own
  - `kids.ts` (SM-48) — the Kids row in the player's box (`bio/KidsRow`):
    yes / no / "?", marked by hand because no free feed says it, saved in
    the browser as `smb.kids` by his roster name ("?" is not saved), and a
    Google search for "<name> children". It sits above DRAFT, so a long box
    never pushes it off the screen. The app has no export, so it is in none
  - `season.ts` (SM-41) — his numbers this season: ESPN's address for them,
    reading its answer, the card's four tiles and the whole words. The browser
    asks ESPN when a player is picked (`bio/useSeasonStats.ts`)
  - `teams.ts` + `data/stints.ts` (SM-31) — the Teams row in the ⓘ box
    (`teamsText`, one line; `stintText` is its hover): each team he played for (ESPN's season log) and how he got there
    (his draft spot, or NBA.com's movement list: trades, first signings,
    waiver claims since July 2015; re-signings and rookie-scale contracts
    don't count). No import, so `scripts/sync-teams.mjs` runs the same
    file under Node (`npm run sync:teams`). A stint nothing explains
    (a draft-night trade, before 2015) only has its years
  - `hometown.ts` + `data/places.ts` (SM-33) — the 30 arenas, and the
    teams within 100 km of his hometown (US and Canada) for the FROM
    row's "vs Rockets" links (`npm run sync:places`,
    Open-Meteo, no key)
  - `transactions.ts` + `data/bbref.ts` (SM-32) — the ↗ at the end of
    the Teams row: every trade and signing, his Basketball-Reference page at `#all_transactions`. The ids
    come from its per-game pages (3 seasons) and the last 2 drafts, read
    in a real browser (`npm run sync:bbref`; 523 of 531 found). Without an
    id the link is its search, which since 2026-12-18 (or earlier) shows a
    list instead of jumping to the player
  - `whiteboard.ts` — the "Put on whiteboard" button (SM-12): the one line
    of JSON the gauntlet's Stats card reads (GT-35), or null when the card
    can't draw the question
  - `sites.ts` — the "Other sites" buttons: which page of ESPN,
    Basketball-Reference, CraftedNBA and NBA.com fits the current selection, and why
    each site is there
  - `data/players.ts` — the 2026-27 player list (generated by
    `scripts/sync-players.mjs`)
  - `data/bios.ts` — each roster player's draft, college seasons, birthplace,
    ESPN id, CraftedNBA page and team now (generated by `scripts/sync-bios.mjs`; its
    own chunk, loaded after a player is picked)
  - `face.ts` + `data/faces.ts` (SM-21) — the picture in the question box:
    each roster player's shirt number and ESPN photo id (generated by
    `scripts/sync-faces.mjs`, `npm run sync:faces`; its own chunk), photo
    and team-logo addresses on ESPN's resizing image server, and the NBA
    logo for League (NBA) (SM-25)
- `lib/` — browser helpers: safe localStorage, clipboard, build info, the
  font wait before first paint, `useDismiss` (close on Escape / outside),
  `useMediaQuery` (`PHONE_QUERY`: the 640px phone layout), `useTyping` (a
  text box has the focus, so a phone's keyboard is up), `share` (the
  phone's share menu).
- `features/` — the header (`nav/`: the places); question card and the
  phone's Ask bar (`question/AskBar`); the player's card and a team's line (`bio/`); the
  other-sites row (`sites/`); filters (chips and switches, player and team
  comboboxes, their shared dropdown `SuggestionList`); Recent + Pinned list;
  the default-selections gear and popover.
- `app/` — the page; holds the one `QueryState`, mirrored in the address
  bar by `useUrlQuery`.
- `reference/statmuse-builder.html` — the original single-file build this was
  ported from.

## What works now (v0.67.0)

Newest first. Older entries describe the header as it was then.

- **The header in two zones, Batch A of 2027-01-02** (v0.64.0 to v0.67.0,
  SM-51 to SM-54): `QuestionCard` is a grid: the question and its buttons
  left, the player's card (`bio/PlayerCard`, `--player-card-w`) right, the
  sites under the left zone. Under 640px the card goes under the question. No
  roster player: no card, and the left zone takes the width; a team keeps its
  line (`bio/TeamLine`) after the buttons and its logo in the corner.
  - Card: photo, "#77 · LAL · 27", "9th year · $49.5M, 2 more yrs", four
    tiles. All its room is kept while the data loads.
  - Box: `bioRows`. `--player-box-w` is set so the widest From row in the
    data fits on one line; the Teams row may take two (Dennis Schroder's 11
    teams take three). With several colleges the row names the last one
    ("3rd college") and the hover lists them all.
  - Sites: `SiteRow` measures the chips and puts what does not fit behind
    "+4". A phone keeps them all, two per row. A chip shows only its name; the
    hover (`siteHover`) starts with its few words. The "Trades" chip is named
    for what it opens, or there would be two "Basketball-Reference".
  - "Transactions" (SM-54) is one fixed Spotrac page; nothing here opens it.

- **Narrow windows, Batch B** (v0.63.0, SM-50): CalendarKit's
  `docs/NARROW.md` (its CK-201) has the rules and the window sizes; this is
  the same pass here. All of it is CSS, in "SM-50" `@media` blocks, for a
  mouse only (`pointer: fine`): phones and tablets keep the finger sizes.
  What each window gives up, on both tabs:

  | Window | Player and Team leaders | History |
  |---|---|---|
  | 1280 and wider | nothing (Vs player has smaller edges under 1366) | nothing |
  | 960 (560 to 1099) | empty space in buttons and chips; the small words on the "Other sites" buttons (hover has them); a long address is cut with "…" (hover, Copy link) | nothing |
  | 640 (560 to 640) | also the address and the picture's size, as on a phone; the short filters stay side by side | nothing |

  `e2e/narrow.spec.ts` opens every screen at every size, scrolls it to its
  end and lists what does not fit (`e2e/fit.ts`). A new screen or box that
  opens goes on its list.

- **The data updates itself, Batch D** (v0.60.0, SM-47): the `daily data`
  workflow (`.github/workflows/daily-data.yml`, 10:23 UTC) runs
  `scripts/sync-daily.mjs` (`npm run sync:daily`, about 2 minutes): players,
  bios, faces, salaries, stints, team info and `data/players.json`. The safety
  check and its limits are in `domain/syncCheck.ts` (`SYNC_LIMITS`: more than
  10 players gone, more than 40 with a new team, a field most have lost by more
  than 5%): then the run is red, GitHub emails the owner, and yesterday's data
  stays. When the big change is real: GitHub → Actions → daily data → Run
  workflow, tick "accept". Only dates changed: no commit, no deployment.
  Otherwise it commits, pushes and runs `scripts/deploy.mjs` itself. These
  commits do not raise the version. CraftedNBA pages already known are kept,
  not opened again. When NBA.com's list of moves does not answer, the known
  "how he got there" stays and a new team shows a dash. By hand still:
  `sync:bbref`, `sync:nba-ids`, `sync:places`, `sync:salaryswish`, `data/teamPeople.ts`.
  So: `git pull` before working, and no test may expect a roster detail that
  a trade changes. The player's box ends with "Data from 30 Dec"
  (`syncedDetail`), the day of the last update that changed something.

- **Cursor in the first box on load, Batch A** (v0.50.0, SM-35): `App`
  focuses Player (or Team) once, on a computer only: not the 640px phone
  layout, and the main pointer is a mouse (`MOUSE_QUERY`), so a phone held
  sideways or a tablet gets no keyboard. `lib/quietFocus.ts` keeps the list
  shut until the first press or key; both comboboxes ask `isQuiet`. A click
  or the down arrow in a focused box with a shut list opens it. Tests:
  `e2e/focus.spec.ts`, one phone test.

- **Without left, With right, Batch A** (v0.52.0, SM-37): the two boxes
  swapped places in `Filters.tsx`, in both modes (on a phone Without is the
  upper one), because Without is used more. The question still says "with X
  without Y".

- **With and Without in Team leaders, Batch A** (v0.51.0, SM-36): both boxes
  show for a team, not for League (NBA) (`HIDDEN_IN_LEAGUE` in
  `domain/availability.ts`), with a leaders example in their "?"
  (`LEADERS_HELP`). They go where Player mode puts them, before the result
  and period. As in Player mode, the share link carries them and the saved
  defaults do not (boxes always start empty). The With swap stays Player only.

- **History page, Batch E** (v0.49.0, SM-34): "View more" under Recent
  opens `#history` (`app/useHistoryPage.ts`; a reload stays there,
  Back returns). `HistoryPage` replaces the builder and Recent under the
  header; rows are `features/recent/SearchRow.tsx`, shared with Recent
  and Pinned. A pinned search shows there with ★ (no ✕). A jump (Edit, a
  header place) pushes the builder's address without the hash
  (`useUrlQuery`'s `write`). Tests: `e2e/history.spec.ts`, one phone
  test.

- **Several names in With, Without and Opponent, Batch A** (v0.38.0,
  SM-23): `opponent`, `withPlayer` and `without` in `QueryState` are
  lists (at most `MAX_NAMES` = 3; `addName` / `removeName` /
  `joinNames` in query.ts). The question says "A and B" / "A, B and C",
  in the order picked. UI: `features/filters/NameBox.tsx` shows each name
  as a chip with a ✕ around the existing combobox (which gets `onPick`,
  `exclude`, `full`, `onBackspaceEmpty`); a typed name is added on
  Enter, a suggestion, or leaving the box. Full: "3 is the most StatMuse
  answers well" under the box. Each of the three rows has a "?" (TapTip,
  `placement="below"`) with what several names mean and an example.
  Address: the name repeats (`?without=A&without=B`), commas also read;
  old one-name links and Recent entries (text, not a list) still load.
  NBA.com takes only the first opponent (its tooltip says so); the
  whiteboard card is off with two or more opponents.

- **Photo and shirt number, Batch E** (v0.37.0, SM-21): a roster player's
  ESPN photo with "#22" beside it in the top-right corner of Your question
  (Team leaders: the team's logo). Absolutely placed, so the box keeps its
  height; the question keeps `--face-room` free on its right. Phone: a
  smaller photo with the number on its corner. No photo or no number on
  ESPN: that part is left out; a photo that fails to load is hidden.
  ESPN, not NBA.com, by the owner's choice (2026-12-13): NBA.com's photos
  need NBA player ids the app doesn't have. Check the photos' terms again
  before going public (SM-22).

- **Put on whiteboard, Batch B** (v0.35.0, SM-12): the last button of the
  question's row (at 1280 it starts the second line) copies `{"gauntlet":"stats","v":1,"espn","player",
  "opp"?,"last","stats"?,"statmuse"}` for gauntlet's `readStatsPaste`
  (its `src/stats/espn.ts`). On only for a roster player (ESPN id from the
  bios chunk), Averages or Game by game, a "last N games" period, an
  opponent or none, no other filter. Off: "This season" and Any (owner,
  2026-12-12: the card fills up with older seasons' games), quarters,
  without, vs player, court, rest, result, highs, teams, leaders. Off it is
  `aria-disabled` but pressable, and says why in a line under the buttons
  (the corner toast was too long for a phone).
- **Phones, Batch D** (v0.32.0 to v0.34.0, SM-17 to SM-19):
  - SM-17: installable. `public/manifest.webmanifest` (standalone, dark
    `--color-bg` as background and theme colour) and PNG icons in
    `public/icons/`, drawn from the favicon by `scripts/make-icons.mjs`
    (re-run it if the favicon changes). No service worker, no offline mode.
  - SM-18: under 640px, once something is saved, a Recent button in the
    header (left of the gear) scrolls the Recent heading to the top. The
    Recent section is at least a screen tall on phones so it can.
  - SM-19: the name boxes (`PlayerCombobox`, `TeamCombobox`) set
    `autoCapitalize="words"`, `autoCorrect="off"`, `enterKeyHint="done"`.
- **Phone layout, Batch C** (v0.28.0 to v0.31.0, SM-13 to SM-16), under
  640px only; desktop is unchanged (`e2e/phoneOnly.spec.ts` checks that):
  - SM-13: the Player box and filters come first, then the question card,
    then Recent (`App` swaps the two in the DOM, so tab order matches).
    Once there is a player or team, the Ask bar (`AskBar`) sits under the
    scrolling area: the question on one line and Ask, the card's link. It
    hides while a text box has the focus (keyboard up) and the version label
    moves above it (`--version-bottom`).
  - SM-14: the bio's parts sit side by side split by dots and wrap whole
    (LeBron: 2 rows; Jalen Brunson's long draft part needs 3); the site
    buttons show the name and arrow only, two per row.
  - SM-15: with `navigator.share`, one Share button replaces Copy question
    and Copy link (`domain/share.ts` says what is shared); Ask has its own
    line, Share / Clear all / Swap players share the next.
  - SM-16: the statmuse.com address line is hidden.
- **Season highs** (v0.27.0): a fourth How choice. "LeBron James most
  points in a game this season"; Period offers only This season (the
  default) and Last season, no "last N games". Other periods stay saved and
  come back in the other views. `isSeasonHigh` and `defaultPeriod` in
  `domain/availability.ts`. On a phone the four How choices are a 2 x 2 grid.
- **Career highs** (v0.26.0; named "Best game" until v0.26.1, the owner
  found "Career highs" clearer): a third How choice beside
  Averages and Game by game. "LeBron James most points in a game" is his
  career high; a period makes it a season high; a team in the Player box
  gets the team's best game. `isBestGame` in `domain/availability.ts`, the
  words in `statWords` (`domain/query.ts`).
- **Tests name a missing site file** (v0.23.1, tests only): every e2e test
  fails with a plain message when the site does not serve one of its built
  files (`e2e/test.ts`, `watchAssets`). Found 2026-11-20: seconds after a
  deploy the live stylesheet did not arrive once, and a test failed on a
  position instead (an unstyled page puts the background line at x = 8).
  `npm run e2e:prod` now tries a failed test once more

- **One-line header** (v0.22.0, v0.23.0): the breadcrumb, the "Go anywhere"
  search (Ctrl+K) and the header's own back / forward arrows are removed; the owner found them unnecessary on a site
  with two places. The header is one line, always on top:
  the two places (**Player** and **Team leaders**), the defaults gear at the
  right. 51px tall (59px under 700px wide, where the places are icons with
  labels). This app no longer follows backlogkit's `NAV_PATTERN.md` for the
  header's first line
- **Other sites** (v0.21.0, SM-5): an "Other sites" row under the action
  buttons, shown once there is a player or team. Each button names the site
  and what opens; the hover says more. All free, no sign-in:
  - **ESPN** (a whole table at once; StatMuse answers one split per
    question and hides tables behind a sign-up prompt after a few): a roster
    player in Averages opens his Splits page (home, away, wins, losses, each
    month, each opponent), in Game by game his game log; a team opens its
    stats table; the league opens the league table sorted by the chosen stat
    (turnovers the right way round); a name not on a roster opens ESPN's
    search
  - **Basketball-Reference** (everything on one page): a player's whole
    career (through its search: it used to land on his page when the name
    was unique; by 2026-12-18 it shows a short list to pick from, so it is
    one click more), a team's season page, the league leaders page
  - **CraftedNBA** (shot chart and skill ratings; StatMuse has neither):
    roster players only; 520 of 531 have a page (each checked by the sync);
    for the others the button is shown but goes nowhere and says so
  - **NBA.com · Potential assists** (v0.25.0, SM-8; StatMuse does not know
    this number): NBA.com's passing table (passes, assists, secondary and
    potential assists). It has no filter for one player, so a roster player
    gets his team's table (team from `data/bios.ts`; not a link while his
    record loads; no button for a name not on a roster); a team its table;
    the league the plain page. Filters that go along (each checked on the
    live page, 2026-12-01): last N games, opponent, home/away, wins/losses,
    last season, playoffs (last season's until April 15), and totals for
    Game by game. Quarters, vs player, without, back-to-backs and career
    are left out, and the hover says so
  `node scripts/check-sites.mjs` opens every kind of link on the real sites
  (all 30 teams on ESPN and Basketball-Reference, the league table by each
  stat, sample players): run it after changing `domain/sites.ts`.
  NBA.com refuses scripts (403 "Access Denied", even in real Chrome), so
  its link is checked by hand in a normal browser, and only its address is
  tested. Sites that need NBA.com player ids (PBP Stats) are not linked
- **Draft, college and hometown** (v0.20.0, SM-4): with a roster player in
  the Player box (Player place, both views), a line right of the last action
  button: "Draft 2023, pick 1 (SAS) · No US college · France". The draft
  part opens that year's whole draft on ESPN (SM-49; every year from 2003
  to 2026 has a page), and the box adds a smaller link to
  Basketball-Reference's page of it, with career numbers; the college
  part opens that college team's season on ESPN (every teammate with his
  numbers). Hover the line, or press its ⓘ (phones), for the full details:
  the drafting team by name, each college season with points / rebounds /
  assists a game and its own link, the birth city. Data: ESPN's public API,
  synced by `npm run sync:bios` into `domain/data/bios.ts` (a separate
  chunk, fetched only after a full roster name is in the box; the slot is
  reserved from the first paint, so nothing jumps). Not shown: the pre-NBA
  club of players without a US college (no free source reachable: NBA.com
  refuses scripts), college seasons before 2002-03 have no link (ESPN has no
  page), 10 players have no birthplace on ESPN. No draft record on ESPN is
  shown as "Not drafted" (108 players; spot-checked). Re-run the sync after
  trades and signings, like the player list
- **The player line, redone** (v0.42.0, SM-26): "SAS · 22 · 4th year ·
  $16.9M · Draft 2023, pick 1 (SAS) ↗ · No US college · France ⓘ": who he
  is now (team, age, NBA year, pay), then where he came from. Age and year
  are one pair; their hover gives the birth date and first NBA season.
  Age is worked out on the day from the birth date. NBA year is ESPN's
  `experience`: 0 in a first season, then the number of the season he is in
  (so it never reads 1; synced as seasons before this one). Seasons missed
  before a first game never count; missed mid-career it varies (Jamal
  Murray's 2021-22 is not counted, Kawhi's and Klay's are). On a computer,
  when the line is too long it gives up, in order: the drafting team when
  it is his team now, "No US college", then his college (the ⓘ box keeps
  everything); nothing is cut with "…". From 1366 px every real line fits
  on one line (longest: Max Christie). Narrower (the slot is 589 px at
  1280), a long line wraps to two lines, which moves the page down once
  when it lands. Phones wrap as before with nothing given up (LeBron now
  takes three rows, was two). SM-41 changed the fitting, see the next one
- **Trades button** (v0.57.0, SM-44): "Basketball-Reference · Trades" in Other
  sites, before Salary Swish, for a roster player only; the same address as
  the details' moves link (`movesLink`). On a phone it is the one button that
  keeps its small word, next to the other Basketball-Reference one. Ten
  buttons: four lines at 1280, three at 1366, two at the owner's 1900x870.
- **Years left and his whole contract** (v0.56.0, SM-43): "$40.8M · 4 more
  yrs ↗" on the line (`yearsLeft` in `bio.ts`, from `salaries.ts`), a link to
  his Salary Swish page (`contractUrl` in `salaryswish.ts`): each season,
  options, trade kicker, player trade consent. In a tight window the years go
  last (`fit` 4), the pay never. The hover says "per ESPN": ESPN counts an
  option year for some (Brunson, Randle) and not for others (Beal, Sharpe),
  and misses some new deals (Wembanyama, Amen Thompson read "last year" but
  have signed again). Not Spotrac: on 2026-12-30 it answered this repo's
  browser with 403, so its player numbers could not be read.
  `npm run sync:salaryswish` reads the site's 30 team pages for the 40
  players whose address breaks the usual rule (`data/salaryswish.ts`); all
  531 roster players have a page.
- **One file for the other apps** (v0.55.1, SM-42): `data/players.json` at the
  repo's root (not in `public/`): each roster player's face, number, team,
  birth date, first season, draft, colleges and home town, no salary.
  `scripts/players-file.mjs` writes it; sync:players, sync:bios and
  sync:faces call it at their end, and a unit test fails when it is not in
  step. BetTracker (BT-318) reads it from GitHub's `main`
- **Birthday and this season** (v0.55.0, SM-41): "22 · born 4 Jan 2004 · 4th
  year" (", birthday today" on the day), and a second line "31.2 MIN · 18.4
  PTS · 4.1 REB · 6.3 AST   FG 44.1% · 3P 36.8% · FT 81.0%   42 games". The
  numbers are live: the browser asks ESPN's core API (it lets any page read
  it), for the season in `SALARIES_SEASON`, once per player per visit. 404
  is ESPN's "no games this season": "No games yet this season". No answer:
  the row stays empty. A shot he never tried is left out (ESPN says 0%).
  The ⓘ box has it in whole words. On a computer the line now takes two rows
  before it gives up his college (the slot always keeps room for both and
  the season row, so nothing jumps); at 1900x870 the page still fits.
  Local e2e runs answer with a fixture (`e2e/test.ts`), live runs with ESPN
- **Filter rows line up** (v0.42.1, SM-27): the label column (`--label-col`)
  is 120 px, wide enough for "OPPONENT ?" (112 px) with room to spare; at
  104 px the "?" stuck out and touched the Opponent box. In the rows of text
  boxes (Opponent / Vs player, Without / With, `Row boxes`) the second
  label column is fixed too, so the Vs player and With boxes line up.
  Guarded by `e2e/rowLayout.ts` (1366, 1920 and phone)
- **Shared layout** (v0.19.0, SM-6; backlogkit's `NAV_PATTERN.md`, same
  build as footykit's FK-65 in this app's colours and 44px targets): a
  header always on top, the same height on every screen: the two places, **Player** and **Team leaders**
  (the old Mode switch), and the defaults gear (its breadcrumb, "Go anywhere" search and back / forward arrows were
  removed in v0.22.0 and v0.23.0). The view switch is labelled **How**
  and sits right of the player box. On a phone the places are icons with
  labels; nothing is in a hidden menu.
  **Every choice is in the address bar** (`?player=LeBron+James&stat=points`;
  only what differs from the factory defaults): a reload or a shared link
  shows the same screen, and the browser's back / forward step through pages (a place, a
  view or a saved search is a page; a chip or a
  typed letter only updates the current one). The plain address is the
  start screen (the saved defaults), so old links work. The tab title is
  the question. The first paint waits for the web fonts (1.2s at most), so
  nothing shifts on load. Short labels (FGA, Q1, 2nd night…) explain
  themselves on hover. The "Stat/Muse Builder" title is no longer on screen
  (screen readers still get it)
- **Back-to-back preset** (v0.18.0, SM-3): a "Back-to-back" row (Any / 2nd
  night) in the Court/Result line adds "on the second night of a back to
  back" after the vs/without parts and before the result, in every mode
  (player, team in the Player box, team and league leaders, game log).
  StatMuse reads it as "no rest" (0 days). Saved with the default selections;
  has its own ✕. "1st night" is not offered: StatMuse misread every phrasing
  tried (see "Checked 2026-11-18")
- **Phone-usable** (v0.17.0, SM-1): checked at 390x844 with touch by a
  `phone` Playwright project (`e2e/phone.spec.ts`, runs by default next to
  desktop, locally and in `e2e:prod`): no sideways scroll in any state
  (screenshots saved as test artifacts), 44px+ tap targets, Ask on the first
  screen, and a question built by tapping gives the same link as on desktop.
  Tooltips that carry information open on a tap and close on a tap outside
  (`features/tip/TapTip`): the version badge (commit, build time) and a ☆
  when Pinned is full. The keyboard shrinks the page
  (`interactive-widget=resizes-content`) and dropdowns measure the visual
  viewport, so they stay above it. Desktop is unchanged
- **Pinned searches in the empty box** (v0.16.0): focused and empty, the
  Player and Team boxes list "Pinned searches" first (this mode's pins, max
  5), then recent players/teams, then recent searches. Players and teams of
  pinned searches count as recent names too. Rules: `boxRecents` in
  `domain/recent.ts`
- **Dropdowns float over the page** (v0.16.0): a suggestion list is
  `position: fixed`, placed from its box (`SuggestionList`). It no longer
  makes the builder column taller and follows its box on every frame while
  open. Since v0.27.1 (SM-10) it always opens under the box, never upward
  over the rows above: with little room below it gets shorter (down to
  `--list-min-h`, about two names) and scrolls
- **Swap players** (v0.15.0): "⇄ Swap players" right after "Clear all"
  swaps the Player and Vs player boxes ("Luka Doncic stats vs Devin Booker"
  -> "Devin Booker stats vs Luka Doncic"); every other filter stays. Shown
  only when both boxes are filled (hidden, never disabled), so never in Team
  leaders. Rules: `canSwapPlayers` / `swapPlayers` in `domain/query.ts`.
  SM-30 (v0.44.0): one With player can be swapped too (`canSwapWith` /
  `swapWith`; `swapChoices` gives the buttons). Each button names what you
  get ("⇄ Ja Morant with Deni Avdija"); both kinds share one "⇄ Swap" menu
  when they would not fit one line, and a phone always uses that menu
  (`features/question/SwapButtons.tsx`).
  At 1920px the row (Ask, Copy x2, Clear all, Swap) is one line

- **Teams in the Player box** (v0.15.0): in Player mode the box also
  suggests the 30 StatMuse nicknames (marked "Team"), mixed with players by
  match quality (`domain/subjectSearch.ts`); any typed team works. A team
  there asks for team stats with every filter: "Timberwolves stats without
  Anthony Edwards this season". Hoop Rotations then opens the team page. Team
  leaders mode is unchanged (a team there gives its top players)

- **Hoop Rotations button** (v0.14.0; moved in v0.24.0, SM-7): the first
  button of the "Other sites" row, its name in the accent orange, a link
  (new tab) to the same player or team on rotationkit. Player (both views):
  "Hoop Rotations · When he plays ↗" →
  `rotationkit.vercel.app/#/player?name=<name>` (the typed name counts).
  A team: "When they play ↗" → `#/team/<TRICODE>`. League or an empty box:
  no button. No filters go across. "Hoop Rotations" is a placeholder name,
  one constant in `domain/rotations.ts`. `e2e:prod` also checks that
  rotationkit opens Anfernee Simons' page, not "No rotation data"

- **Pressed buttons are orange, not white** (v0.13.0): a pressed chip or
  switch has a dark orange tint, an accent-orange edge and light orange text
  (`--color-selected`, `--color-selected-ink`, `--color-selected-line`). A
  pressed "Any" / "Full game" has the edge and text but no tint

- **Three kinds of question**, picked with the place tabs in the header and
  the How switch beside the player box:
  - Player / Averages: "LeBron James points in wins last 10 games"
  - Player / Game by game: "LeBron James game log in wins last 5 games" (one
    row per game on StatMuse). Offers exactly what Averages offers (v0.12.0):
    every stat, filter and period. "All stats" is a plain "game log"; one
    stat goes in front ("LeBron James points game log last 5 games")
  - Player / Career highs (v0.26.0, view `best`): "LeBron James most points in a game" — a
    career high, or the best game in the chosen period ("last season" gives
    a season high). Works for a team in the Player box ("Lakers most points
    in a game"). Every filter; every stat but "All stats" (Points is the
    default)
  - Player / Season highs (v0.27.0, view `season`): "LeBron James most
    points in a game this season" (or last season). Period offers only
    those two. On a phone the four How choices sit in two rows of two
  - Team leaders: "Celtics points leaders in the 4th quarter in wins last 10
    games" (a ranked list). The first row is a team box, with "League (NBA)"
    first for league-wide leaders. No "All stats", Turnovers or Vs
    player; League also has no "last N games", With or Without
  Switching mode keeps every filter (a hidden one is only left out of the
  question) and each mode remembers its own player/team
- Starts empty: no player, "All stats", every filter on "Any" (the "factory
  defaults")
- **Default selections** (v0.11.0): a gear button at the right end of the
  header opens a small popover with "Set current selection as
  default" and "Reset to factory defaults"; the pressed button says "Saved" /
  "Reset done" for 1.5s. It closes on a click outside and on Escape, and
  floats over the page (no extra height). Saved: mode, view, stat, quarter,
  court, result, period and a custom "last N" (`smb.defaults`, with
  `version: 1`). Never saved: player, team, opponent, vs player, with, without.
  On load the saved rows are pressed; a corrupt entry, another version, or a
  value that is no longer a chip falls back to the factory default for that
  row. Reset removes the key and puts the button rows (mode and view too)
  back at once, leaving the boxes alone. Rules in `domain/defaults.ts`
- Live question preview (sentence + exact URL)
- Player box with suggestions from 528 players on 2026-27 NBA rosters
  (synced 2026-11-18, after camp cuts; 622 in preseason; from ESPN's public roster API; `npm run sync:players`
  refreshes it); any typed name works. Arrow keys + Enter pick a suggestion;
  Enter with a player chosen sends the question
- **Recents in the first box**: focused and empty, the player box lists
  "Recent players" (max 5; picking one fills only the player) and "Recent
  searches" (max 5; picking one loads the whole query). One letter typed and
  it is the normal suggestion list. The team box does the same with recent
  teams / leaders searches, followed by the full team list
- Chips: stat (all / points / rebounds / assists / FGA / FGM / 3PA / 3PM /
  steals / blocks / turnovers / minutes), quarter/half, home/away,
  wins/losses, period (last 5/10/20, this season, last season, playoffs,
  career) + custom "last N games" (1–82, wins over the chips)
- Opponent box: a dropdown you can type into (nickname or city); only a real
  team is kept
- Vs player box (next to Opponent), Without and With boxes (a teammate who
  sat out / played; next to each other) (player mode, every view). "with X
  without Y" checked on StatMuse 2026-12-12 (SM-20)
- **Clear**: "Clear all" empties the boxes, puts the filter rows back to the
  saved defaults (factory ones when none are saved), keeps the current mode
  and view, and focuses the first box; each filter has a small ✕ that shows
  only when it is off its factory default ("Any" / "All stats") and resets
  just that filter to it (Period's also clears "last N")
- Ask StatMuse (a real link, new tab), Copy question, Copy link.
  **Ctrl+Enter** (Cmd+Enter on Mac) anywhere presses Ask
- A note under the question ("StatMuse may not understand this many
  filters") when Vs player and Without are both set and 4+ filters are active
- Recent: last 12 sent questions in localStorage; Edit loads one back, ✕
  removes it. **Pinned**: ☆ on a Recent row moves it to a Pinned group above
  (max 12, never expire, not counted in the 12 recents, saved under
  `smb.pinned`); ★ sends it back to Recent
- **Full-width layout with big click targets** (v0.9.0): the page starts at
  the left edge (24px padding) and uses the whole window; the builder takes
  the space, Recent is a fixed 380px column on the right (below the builder
  under 1100px). Chips and switches are 48px tall with 17px text, action
  buttons and text boxes 52px, Recent rows 52px with 44x44 star / ✕ / Edit
  buttons set apart. Sizes are tokens (`--control-h`, `--input-h`, `--hit`).
  At 1920px every chip group is on one line and everything fits one screen.
  At 1366x768 Stat and Period wrap to two lines. Fits a 375px phone with no
  sideways scroll
- **The page never scrolls** (v0.10.0): the app is exactly the window height
  (`100dvh`, `overflow: hidden` on html/body). The Recent column fills the
  height; the "Recent" heading stays put and only its list scrolls (Pinned
  does the same, up to 45% of the column). A builder that does not fit
  (1366x768) scrolls inside its own column. In one column (under 1100px,
  phones) the area under the header scrolls as one. Scrollbars are slim and
  in the theme's line colour
- **Version badge**: "v0.8.0" small and muted in the bottom-right corner,
  with the commit and build time in its tooltip; the same three values are
  served at `/version.json` (no-cache on Vercel, via `vercel.json`).
  `vite.config.ts` reads them at build time. CI (`.github/workflows/ci.yml`)
  runs `npm run check-version`, which fails a push that changes the app
  without raising the version, then `npm run check`. `npm run wait-live`
  waits until the live site serves the new version
- Dark theme only (the opt-in light theme was removed in v0.7.0)
- Old Recent entries (saved before v0.7, without mode/team/view) load as
  player mode, averages
- Tests: 292 unit tests (domain + the version check), 110 Playwright e2e tests (86 desktop, 24 phone; four run only in `e2e:prod`, two only locally). `npm run check`
  runs lint + typecheck + unit + e2e; `npm run e2e:prod` runs the 23 tests
  tagged `@live` against the live site
- **Live test runs stay under Vercel's DDoS mitigation** (2026-11-18): a
  full `e2e:prod` run (desktop + phone) tripped Vercel's automatic DDoS
  mitigation (`sys_dos_mitigation`, a "Security Checkpoint" page with HTTP
  403 for several minutes). On the Hobby plan it cannot be bypassed (System
  Bypass needs Pro, and a custom firewall rule does not skip it), so the
  tests send less: `e2e/test.ts` caches the hashed `/assets/*` files per
  worker, and live runs use 2 workers. That was not enough (the IP got a
  ~20 min "persistent challenge" after ~30 tests). Pausing the mitigation
  for the run (tried in v0.18.1) does not work either: Vercel answers "IP
  Bypass is unavailable ... Pro and Enterprise plans include it" (402, seen
  2026-11-20 when the owner confirmed the prompt). So, the owner's choice
  (2026-11-20, "a personal tool right now"): `npm run e2e:prod`
  (`scripts/e2e-prod.mjs`) runs only the tests tagged `@live` (13: the four
  live-only ones, plus one or two per feature, desktop and phone), one
  browser at a time, about a minute, no prompt. The full suite runs on the
  same production build locally and in CI. `npm run e2e:prod -- --all`
  still tries everything (expect the 403).
  `npx vercel firewall overview` shows challenged requests

## StatMuse compatibility

Rule: a chip or filter is only offered in a mode where a real StatMuse page
answered that phrasing correctly. The rules live in `domain/availability.ts`.

### Checked 2026-12-20 (With and Without in Team leaders, SM-36)

Opened in a browser; each was compared with the same question without the
name, or names the players in its answer sentence.

| Question | Result |
|---|---|
| Grizzlies points leaders last 5 games without Ty Jerome | answered: "in the last 5 team games without Ty Jerome" (Coward 24.8) |
| Grizzlies points leaders without Ty Jerome last 5 games | the same answer (the app's word order) |
| Grizzlies points leaders with Ja Morant last 10 games | answered: the last 10 with Morant (Jackson Jr. 21.7; without "with": Coward 20.7) |
| Lakers points leaders with Luka Doncic last season | applied: the same leader, the others' numbers change (Reaves 23.3 -> 22.0) |
| Lakers points leaders with Austin Reaves last season | answered: "with Austin Reaves" (Doncic 33.5 -> 34.0) |
| Celtics rebounds leaders with Jaylen Brown this season | answered for 2025-26, the last season they played together, and says so |
| Lakers points leaders without Luka Doncic and LeBron James last season | answered: both named (Reaves 39.0) |
| ... without Luka Doncic, LeBron James and Austin Reaves last season | answered: all three named (Hachimura 16.3) |
| ... with Luka Doncic, LeBron James and Austin Reaves last season | answered (Doncic 33.3) |
| ... with LeBron James without Luka Doncic last season | applied: James 22.2 (without "with": Reaves 28.6) |
| Grizzlies points leaders in the 4th quarter without Ty Jerome last 5 games | answered: quarter, name and period all said |
| Lakers points leaders at home vs Warriors without Luka Doncic in wins last season | answered, every filter said (James 20.0) |
| ... without Luka Doncic on the second night of a back to back last season | answered: "exactly 0 days of rest" (Reaves 38.5) |

A player who is the leader himself is often not named again in the sentence
("with Luka Doncic": the leader is Doncic), so compare the numbers.

### Checked 2026-12-16 (three names in one box, SM-23)

Fetched; answer sentence only. All three names applied in each.
- "anthony davis stats this season without luka doncic, kyrie irving and
  klay thompson": 23 games without all three.
- "lebron james stats this season with luka doncic, austin reaves and
  deandre ayton": 27 games with all three (StatMuse answered for 2025-26).
- "lebron james stats vs celtics, knicks and warriors last season":
  5 games, against all three teams.

### Checked 2026-12-04 (Season highs)

Fetched; answer sentence only. Each answered one game in the right season.

| Question | Result |
|---|---|
| LeBron James most points in a game this season | answered: 25 vs Heat, 11/25/2026 (2026-27) |
| LeBron James season high points | the same game (not used: "most ... in a game" takes filters) |
| Lakers most points in a game this season | answered: 138 vs Heat, 11/2/2026 |
| Jayson Tatum most rebounds in a game on the road this season | answered: 10 at Golden State, 11/22/2026 |
| Stephen Curry most three pointers made in a game in wins last season | answered: 9 at San Antonio, 11/14/2025 (a win) |
| Celtics most assists in a game at home this season | answered: 34 vs Dallas, 11/15/2026 |

### Checked 2026-12-03 (Best game: career highs)

Fetched. Every page answered with one game (or one quarter / half) and
applied every filter.

| Question | Result |
|---|---|
| LeBron James most points in a game | answered: 61 vs Charlotte, 3/3/2014 (all-time) |
| LeBron James career high points | the same game (not used: "most ... in a game" takes filters) |
| LeBron James most points in a game career | the same game |
| LeBron James most points in a game last season | answered: 36 at the Clippers, 12/20/2025 (2025-26) |
| LeBron James most points in a game vs Warriors in wins | answered: 56, 3/5/2022 |
| LeBron James most rebounds in a game in the 4th quarter | answered: 9 in a 4th quarter, 12/23/2009 |
| LeBron James most three pointers made in a game in the playoffs | answered: 7, 4/30/2006 |
| LeBron James most points in a game last 10 games | answered: best of his last 10 (25, 11/25/2026) |
| LeBron James most points in a game without Anthony Davis on the road | answered: 57 at Washington, 11/3/2017 |
| Lakers most points in a game | answered: 162 vs Golden State, 3/19/1972 (franchise all-time) |
| Lakers most points in a game last season | answered: 143 at Utah, 12/18/2025 |
| Lakers most points in a game career | the franchise all-time game again |
| Lakers most assists in a game in the 1st half at home | answered: 22 in a home 1st half (tied 4 times) |

### Checked 2026-11-18 (back-to-backs, SM-3 step 1)

Opened in a browser. Each answer fell back to 2025-26 ("this season" has few
games yet); DR is StatMuse's days-of-rest column.

| Question | Result |
|---|---|
| LeBron James stats on the second night of a back to back this season | answered: 6 games "on no rest" (DR 0), 2025-26 |
| Lakers stats on the second night of a back to back last season | answered: 9-5, 116.5 PPG "on no rest" |
| Lakers points leaders on the second night of a back to back last season | answered: ranked list, "exactly 0 days of rest" (Doncic 39.4) |
| LeBron James game log on the second night of a back to back in wins last season | answered: one row per game, wins and no rest applied |
| LeBron James stats on the first night of a back to back last season | **wrong games**: the same 0-rest games (1/13, 1/18) as the 2nd night |
| LeBron James stats in the first game of a back to back last season | **wrong games**: again a 0-rest game (1/13) |
| NBA points leaders on the second night of a back to back last season | answered: league-wide ranked list "on no rest" |
| Jayson Tatum points in the 4th quarter on the road vs Knicks on the second night of a back to back career | answered, every filter echoed back (the app's word order) |

### Checked 2026-11-15 (team in the Player box)

| Question | Result |
|---|---|
| Timberwolves stats this season without Anthony Edwards | answered: 6-3, 116.7 PPG without Edwards, 9-game table (checked by the owner, and fetched) |
| Timberwolves stats without Anthony Edwards this season | the same answer (the app's word order; fetched) |

### Checked 2026-11-12 (leaders, game log, new stats)

Opened in a browser. After about 7 pages StatMuse hid the result table behind
a "create a free account" prompt, so the later rows were judged from the
answer sentence alone ("sentence only"); the sentence still states the stat
and every filter it applied.

| Question | Result |
|---|---|
| Lakers assists leaders this season | answered: ranked list, per game (confirmed by the owner) |
| Celtics points leaders in the 4th quarter in wins last 10 games | answered, all three filters ("last 10 team games") (confirmed by the owner) |
| LeBron James game log in wins last 5 games | answered: one row per game, wins applied (confirmed by the owner) |
| Lakers rebounds leaders at home vs Warriors last season | answered: ranked list, all filters applied (2025-26, vs Warriors, at home) |
| NBA assists leaders this season | answered: league-wide ranked list |
| Lakers steals leaders this season | answered: ranked list (SPG) |
| Lakers blocks leaders this season | answered: ranked list (BPG) |
| Lakers field goals attempted leaders this season | answered: ranked list, by **total** attempts, not per game |
| Lakers three pointers made leaders this season | answered: ranked list (per game) |
| Lakers field goals made leaders this season | answered, per game (sentence only) |
| Lakers three pointers attempted leaders this season | answered, per game (sentence only) |
| LeBron James turnovers last 10 games | answered: 27 in his last 10, with a game table |
| LeBron James minutes last 10 games | answered: 326 minutes in his last 10 (sentence only) |
| Lakers turnovers leaders this season | **wrong way round**: "the fewest turnovers per game" (a bench player at 0.1). Turnovers is hidden in leaders mode |
| Lakers minutes leaders this season | answered: most minutes per game (sentence only) |
| LeBron James game log in the 4th quarter last 5 games | answered: latest game's 4th quarter (sentence only; the per-game rows were not visible) |
| LeBron James game log vs Warriors last season | answered: a 2025-26 game vs the Warriors (sentence only; rows not visible) |
| Lakers points leaders in the playoffs | answered: all-time Lakers playoff PPG (sentence only) |
| Lakers points leaders career | answered: all-time Lakers PPG (sentence only) |
| Lakers points leaders | answered: this season (sentence only) |
| Lakers points leaders last 7 games | answered: "last 7 team games" (sentence only) |
| NBA points leaders last season / in the playoffs / career | answered (sentence only) |
| NBA points leaders in the 4th quarter at home vs Lakers in wins this season | answered, all filters (sentence only) |
| NBA points leaders in the 4th quarter in wins last 10 games | **misread**: each player's own last 10 games, all-time (answer: Kobe Bryant). "Last N games" is hidden for League |

### Checked 2026-11-12 (game log, the rest of the averages options)

All sentence only (the sign-up prompt hid the per-game rows from the first
page), so each row shows StatMuse understood the stat and filters, not that
the table lists one row per game.

| Question | Result |
|---|---|
| LeBron James game log at home last 5 games | answered: latest home game |
| LeBron James game log on the road last season | answered: a 2025-26 road game |
| LeBron James points game log last 5 games | answered: points only |
| LeBron James minutes game log in the 4th quarter last 5 games | answered: 4th-quarter minutes |
| LeBron James game log this season | answered |
| LeBron James game log in the playoffs | answered: a 2026 playoff game |
| LeBron James game log career | answered |
| LeBron James game log vs Stephen Curry | answered ("versus Stephen Curry") |
| LeBron James game log without Joel Embiid | answered ("without Joel Embiid") |
| LeBron James three pointers made game log at home vs Warriors vs Stephen Curry in wins career | answered, every filter echoed back |

### Checked 2026-10-17 (player questions)

Fetched 14 generated URLs from statmuse.com; 13 got a real answer:

| Question | Result |
|---|---|
| LeBron James stats last 10 games | answered |
| Stephen Curry three pointers made at home this season | answered, but "couldn't find anything for this season" and fell back to 2025-26 (the 2026-27 season hadn't started) |
| Jayson Tatum points in the 4th quarter vs Lakers in wins | answered (career) |
| Nikola Jokic points rebounds assists on the road in losses last 20 games | answered, but as total points only, not P+R+A |
| Luka Doncic assists in the 1st half in the playoffs | answered |
| Anthony Edwards steals in the 3rd quarter at home vs Celtics in wins last 7 games | answered (all filters echoed back) |
| Victor Wembanyama blocks in the 2nd half career | answered |
| De'Aaron Fox stats vs Trail Blazers last season | answered |
| Cooper Flagg points vs Kon Knueppel | answered (career, "versus Kon Knueppel") |
| LeBron James points vs Warriors vs Stephen Curry | answered (both "vs" parts echoed back) |
| Draymond Green stats without Stephen Curry | answered (career) |
| Draymond Green points vs Lakers vs LeBron James without Stephen Curry | answered |
| Draymond Green points vs Lakers vs LeBron James without Stephen Curry in wins | **no answer** (generic page) |
| LeBron James stats in the 1st quarter on the road in losses career | answered |

This is a sample, not proof that every combination works.

## Next steps

- Re-check the "sentence only" rows with a signed-in StatMuse account (or
  after the free-view limit resets), above all the game log rows: confirm
  each one really lists one row per game
- Re-run `sync:places`, `sync:bbref` and `sync:salaryswish` now and then, for
  new players (the rest updates itself every day, SM-47)
- After changing `domain/sites.ts`: `node scripts/check-sites.mjs` (opens
  every kind of link on ESPN, Basketball-Reference and CraftedNBA)

## Open problems

- The full e2e suite never runs against the live site (Vercel's DDoS
  mitigation; pausing it needs the Pro plan). Only the 23 `@live` tests do.
  If even that run is challenged, it fails with "element(s) not found" and
  timeouts, not app errors: wait until the site answers 200 and re-run.
- StatMuse now hides the result table behind a sign-up prompt after a few
  questions, so checks past that point only see the answer sentence.
- "Turnovers leaders" is ranked fewest-first on StatMuse, so there is no
  turnovers chip in leaders mode. A different phrasing ("most turnovers")
  might work but has not been checked.
- "FGA leaders" ranks by season total while the other leader stats are per
  game. Offered as is.
- Stacking too many filters can lose StatMuse: team + vs player + without +
  wins got no answer, though each 4-filter subset did. The app now warns.
- "This season" returns last season's numbers until the new season has games.
- The player list is ESPN's rosters of the last daily update (incl. two-way
  players); a signing gets no suggestion until then (typing still works).
- At 1366x768 the filter rows do not all fit (the 48px+ targets need more
  height than that window has), so the builder column scrolls there; the
  last rows are below its fold until you scroll it.
