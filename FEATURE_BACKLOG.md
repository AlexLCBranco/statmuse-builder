# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1 and up: a new item takes the highest SM number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; SM is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").
Dropped, never built, IDs not to be reused: SM-22 (2026-12-14, owner parked going public; not lost: it became idea I-4, with its whole spec), SM-11 (2026-12-10, owner scrapped the ShotCreator button in "Other sites"; it became idea I-3), SM-9 (2026-12-07, owner found the Team leaders switch and said it is fine as it is), SM-2 (the number was skipped on 2026-11-18 and was never an item).

## Ready


### SM-38 — "Other sites": a Radar NBA button
**In short:** With a player picked, the "Other sites" row gets a "Radar NBA" button that opens the live stat tracker he uses.
**Batch:** A
**Why (owner, 2026-12-24):** "radar nba i can see being useful in some player search situations but not as frequent as propmadness but it also should get a link on stamuse builder". The site: https://radarnba.vercel.app/ (live tracking of one player's stat against a target, games of the day, injuries, standings; in Portuguese).
**Read (Claude chat, 2026-12-24):** the row is `src/features/sites/SiteLinks.tsx` with `src/domain/sites.ts`; each button follows the player, team or league in the search bar. No address per player was seen on Radar NBA: its links all stay on the one page.
**What:** A button "Radar NBA" with the words "live stat tracker", shown when a player is picked (not for a team or the league alone), after PropsMadness once SM-39 is built, else last before Salary Swish. It opens the site's front page in a new tab: never an invented address with the player in it. Its hover says so in plain words ("Opens Radar NBA. Pick the player there."). If a real address per player is found later, that is a new item. The row must stay at two lines on a 1280 px screen (SM-28's rule).
**Tests:** unit: the link exists with a player, not with a team only. e2e: pick a player, the button is there with that address and opens a new tab; the row is at most two lines at 1280 px.
**Estimate:** build ~15 min · suite ~5 min

### SM-39 — "Other sites": a PropsMadness button for the player or team
**In short:** The "Other sites" row gets a PropsMadness button that opens the page of the player or team picked in the search bar.
**Batch:** A
Blocked: what is the address of a player's page and of a team's page on PropsMadness (open one of each and paste the address bar)?
**Why (owner, 2026-12-24):** "props madness is player based so whenever i want additional information a player i think i should get a link to that players page or team so probably statmuse builder should get that link that changes with whatever thing i havbe selected on the search bar".
**Read (Claude chat, 2026-12-24):** PropsMadness is a player-prop research tool with a small free tier and a paid plan; its own address and the shape of a player's address could not be read from chat (only reviews and its blog were found). The row is `src/features/sites/SiteLinks.tsx`; the other sites' exact pages come from the player's record (`useBio`) or a slug (`src/domain/slug.ts`).
**What:** A button "PropsMadness" with the words "props research", first after Hoops Junkie: for a player, his page; for a team, the team's page; for the league alone, nothing. The address is built only from the pattern the owner gives; a player whose page cannot be built that way gets the button with no link and a hover that says why (the row's rule for a link with nowhere to go), never the site's front page passed off as his page. The row must stay at two lines on a 1280 px screen.
**Tests:** unit: the address for three players (one with an accent or a suffix in his name) and one team, against the owner's examples. e2e: pick a player, the button opens his page in a new tab; pick a team, the team's.
**Estimate:** build ~25 min · suite ~5 min
