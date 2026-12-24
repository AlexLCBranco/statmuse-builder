# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1 and up: a new item takes the highest SM number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; SM is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").
Dropped, never built, IDs not to be reused: SM-22 (2026-12-14, owner parked going public; not lost: it became idea I-4, with its whole spec), SM-11 (2026-12-10, owner scrapped the ShotCreator button in "Other sites"; it became idea I-3), SM-9 (2026-12-07, owner found the Team leaders switch and said it is fine as it is), SM-2 (the number was skipped on 2026-11-18 and was never an item).

## Ready


### SM-38 — "Other sites": a Radar NBA button
**In short:** With a player picked, the "Other sites" row gets a "Radar NBA" button that opens the live stat tracker he uses.
**Batch:** A
Blocked: can the "Other sites" row take three lines on a 1280 px screen when a player is picked, or should the buttons lose their small grey words (like "props research") so everything fits on two? Measured 2026-12-24: the row already takes three lines there today (since SM-29's Salary Swish button). With both new buttons it still takes three at 1280 px, and goes from two to three at 1366 px. With names only it takes two at 1280 px.
**Why (owner, 2026-12-24):** "radar nba i can see being useful in some player search situations but not as frequent as propmadness but it also should get a link on stamuse builder". The site: https://radarnba.vercel.app/ (live tracking of one player's stat against a target, games of the day, injuries, standings; in Portuguese).
**Read (Claude chat, 2026-12-24):** the row is `src/features/sites/SiteLinks.tsx` with `src/domain/sites.ts`; each button follows the player, team or league in the search bar. No address per player was seen on Radar NBA: its links all stay on the one page.
**What:** A button "Radar NBA" with the words "live stat tracker", shown when a player is picked (not for a team or the league alone), after PropsMadness once SM-39 is built, else last before Salary Swish. It opens the site's front page in a new tab: never an invented address with the player in it. Its hover says so in plain words ("Opens Radar NBA. Pick the player there."). If a real address per player is found later, that is a new item. The row must stay at two lines on a 1280 px screen (SM-28's rule).
**Tests:** unit: the link exists with a player, not with a team only. e2e: pick a player, the button is there with that address and opens a new tab; the row is at most two lines at 1280 px.
**Estimate:** build ~15 min · suite ~5 min

### SM-39 — "Other sites": a PropsMadness button for the player
**In short:** With a player picked, the "Other sites" row gets a PropsMadness button that opens that player's page there.
**Batch:** A
Blocked: same question as SM-38: can the "Other sites" row take three lines on a 1280 px screen when a player is picked, or should the buttons lose their small grey words (like "props research") so everything fits on two? Measured 2026-12-24: the row already takes three lines there today (since SM-29's Salary Swish button). With both new buttons it still takes three at 1280 px, and goes from two to three at 1366 px. With names only it takes two at 1280 px. (Also read for this item, 2026-12-24: the PropsMadness board linked only six players, all with plain names: Shai Gilgeous-Alexander, Jared McCain, Aday Mara, Jonathan Kuminga, Jaden McDaniels, LaMelo Ball. None had an accent, apostrophe, dot or suffix, so by this spec those names get the board link.)
**Answered (2026-12-24):** what is the address of a player's page and of a team's page on PropsMadness? → the owner gave https://propsmadness.com/nba/props; read from it in chat: a player's page is `https://propsmadness.com/nba/players/<name-in-small-letters-with-dashes>` (seen: `shai-gilgeous-alexander`, `jared-mccain`, `aday-mara`); no team page was seen on the site.
**Why (owner, 2026-12-24):** "props madness is player based so whenever i want additional information a player i think i should get a link to that players page or team so probably statmuse builder should get that link that changes with whatever thing i havbe selected on the search bar".
**Read (Claude chat, 2026-12-24):** PropsMadness is a player-prop research tool; its board is open without signing in, with some players locked behind its paid plan. The row is `src/features/sites/SiteLinks.tsx` with `src/domain/sites.ts`; a name becomes an address part in `src/domain/slug.ts`.
**What:** A button "PropsMadness" with the words "props research", first after Hoops Junkie, shown when a player is picked: it opens `https://propsmadness.com/nba/players/<slug>` in a new tab. With a team or the league alone and no player: the button opens the board, https://propsmadness.com/nba/props, and its hover says "PropsMadness has no team pages: this opens tonight's board." The three seen addresses fix the rule for plain names. For a name with an accent, an apostrophe, a dot or a suffix (Jr., III), do not guess: read the board once while building, find one such player there and write the rule from what the site really uses, with that player in the tests; a kind of name not found there gets the board link instead of an invented player address. The row must stay at two lines on a 1280 px screen (SM-28's rule).
**Tests:** unit: the three seen addresses from the three names; the special-name rule from the example found; a team gives the board. e2e: pick a player, the button has his address and opens a new tab; the row is at most two lines at 1280 px.
**Estimate:** build ~25 min · suite ~5 min
