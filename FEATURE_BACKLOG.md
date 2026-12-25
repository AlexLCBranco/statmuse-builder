# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1 and up: a new item takes the highest SM number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; SM is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").
Dropped, never built, IDs not to be reused: SM-22 (2026-12-14, owner parked going public; not lost: it became idea I-4, with its whole spec), SM-11 (2026-12-10, owner scrapped the ShotCreator button in "Other sites"; it became idea I-3), SM-9 (2026-12-07, owner found the Team leaders switch and said it is fine as it is), SM-2 (the number was skipped on 2026-11-18 and was never an item).

## Ready

### SM-40 — Pay button: HoopsHype instead of Salary Swish
**In short:** The "Pay" button in Other sites opens the player's salary page on HoopsHype instead of Salary Swish, if his page there can be reached without a number we do not have.
**Batch:** B
**Answered (2026-12-25):** neither way to HoopsHype is safe, so the button is still Salary Swish: should SM-40 be dropped? Tried 2026-12-25 in a real browser: without the number, all five players got "404 - Page Not Found"; the DuckDuckGo jump was right for Jaren Jackson Jr., Nikola Jokic, Trey Murphy III and De'Aaron Fox, but Victor Wembanyama opened Johnathan Motley's page. → leave that website in but keep the improvement need as an idea
**Why (owner, 2026-12-24):** "cant we use hoopshype for salaries on statmuse builder as the link thing insetad of salary swish".
**Read (Claude chat, 2026-12-24):** the button is `src/domain/salaryswish.ts` (SM-29): `salaryswish.com/players/<first-last>`, built from the name alone. HoopsHype's salary pages look like `https://www.hoopshype.com/salaries/players/jaren-jackson-jr/1078662/` (seen in a web search): the name AND a number that is HoopsHype's own (it is not the NBA's id, his is 1628991). HoopsHype turns scripts away (so did the chat's reader: "robots_disallowed"), so the numbers cannot be collected and the chat could not test whether the address works without one.
**What:**
1. First, once, in a real browser (the e2e browser, by hand in a throwaway script, not in the suite): open `https://www.hoopshype.com/salaries/players/<slug>/` with no number for five players, one with "Jr.", one with an accent (Jokić), one with a suffix (Trey Murphy III). Write what happened in the report.
2. If all five land on the player's salary page: the button becomes "HoopsHype · Pay" with that address, its slug rule in a new `src/domain/hoopshype.ts` with the five as test cases; `salaryswish.ts` and its Site go.
3. If not: the button still becomes "HoopsHype · Pay", through a search that lands on the page: `https://duckduckgo.com/?q=!ducky+site:hoopshype.com/salaries/players+<first+last>` (DuckDuckGo's "first result" jump). Try it for the same five; if any of them lands on the wrong page, change nothing, keep Salary Swish, and say so in the report: a button that opens the wrong player is worse than the one he has.
4. Same rules as today either way: only for a roster player, never a dead link, last in Other sites, the hover says what the page shows. The salary on the player line (SM-24) and its hover (SM-29) are not touched.

Claude chat's choice, not the owner's words: the search jump as the second way, and keeping Salary Swish if neither is sure. Say so in the report.
**Tests:** unit: the slug or the search address for the five names; no button for a team, the league, or a name not on a roster. e2e: a roster player shows "HoopsHype · Pay" with the expected address (the suite does not open HoopsHype).
**Estimate:** build ~25 min · suite ~5 min
