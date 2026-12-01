# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1, SM-2, ... (never reused; SM is this repo's prefix, unique across the owner's repos).

## Ready

### SM-8 — Potential assists link (NBA.com passing)

**In short:** A new "Other sites" button opens NBA.com's passing table, where you see how many of a player's passes led to a shot (potential assists), not only the ones that went in.

Added 2026-12-01 from Claude chat.

Why: StatMuse does not seem to know this number (a StatMuse page for "potential assist leaders" answers with
assists per game). NBA.com has it for free, with no sign-in.

What to build:
- A fourth site in `src/domain/sites.ts` (next to ESPN, Basketball-Reference, CraftedNBA): NBA.com, "Potential assists".
- The link is `https://www.nba.com/stats/players/passing` with filters in the address.
  - Player mode: his team's table (`TeamID=<NBA.com team id>`), so his row is on it.
  - Team leaders mode: that team's table, same address.
  - League: the plain page, no team.
- `PerMode=Totals` when the question is a game log or totals; the page's own default otherwise.
- Hover text says in plain words what a potential assist is: a pass to a teammate who shoots right away, made or missed.

Checked by hand on 2026-12-01 (these work in the address):
`DateFrom=11/30/2026`, `DateTo=11/30/2026`, `PerMode=Totals`, `TeamID=1610612758` (Sacramento).
The table has: passes made, passes received, assists, secondary assists, potential assists.

Not checked yet. Check each on the live page before building it in; never guess that NBA.com understands it:
- A single-player filter in the address. If there is none, the team table is the answer.
- The builder's other filters in the address: last N games, vs opponent, home/away, season, playoffs.
  Pass through only the ones that work. Leave the rest out (the link then opens the season table).
- NBA.com team ids for all 30 teams (only Sacramento's was seen).

Not in this item:
- No potential-assists number shown inside the builder. It is a link only.
- No game-by-game list for one player: NBA.com's table is totals or averages over the dates picked.
  (Hoops Junkie has it per game, on the Tracking tab of a game's box score, `hoopsjunkie.io/games/<date>/<away>-vs-<home>`,
  but that needs a date and both teams, which a player search does not have.)

Tests: unit tests for the new links in `src/domain/sites.test.ts`; add the link kind to `scripts/check-sites.mjs`
and `e2e/sites.spec.ts` like the other sites.
