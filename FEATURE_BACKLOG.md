# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1 and up: a new item takes the highest SM number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; SM is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").
Dropped, never built, IDs not to be reused: SM-11 (2026-12-10, owner scrapped the ShotCreator button in "Other sites"; it became idea I-3), SM-9 (2026-12-07, owner found the Team leaders switch and said it is fine as it is), SM-2 (the number was skipped on 2026-11-18 and was never an item).

## Ready

### SM-21 — The player's photo and shirt number in the question box
**In short:** When a player is chosen, the question box shows his photo and his shirt number.
**Batch:** E
From the owner, 2026-12-13 (picture: "Franz Wagner stats last 5 games", Draft / college / country line): "is it possible to get the statmuse player drawing here or an image and the number or the players jersey".
- Not StatMuse's drawing: those are StatMuse's own artwork and the site is meant to go public (SM-22). Use the NBA's own headshot for the player, and his current shirt number, from the same free NBA data the app already uses for draft / college / country. Check that source really has both before building; never invent a number. A player with no photo shows no picture; with no number, no number.
- Place: the empty right side of the "Your question" box, photo about the height of the box's first two lines, "#22" beside the name line. Nothing in the box moves or gets taller; still one screen without scrolling. Team leaders mode: the team's logo instead.
- Phone: a small photo right of the question; if it would add a line, photo only.
**Tests:** unit: photo address and number for 3 real players (one retired); e2e: pick a player → photo and number show, page height unchanged; a player with no photo.

### SM-22 — Make the site ready for the public
**In short:** The site gets what a stranger needs: its own name, a first-visit explanation, a way to report a problem and a "not connected to StatMuse" line.
From the owner, 2026-12-13: "lets try to make statmuse builder public somehow what do we need to do".
Blocked: does the owner want this site to go public now? Owner, 2026-12-13: not now ("its a lot of trouble to get into for a free tool", "it aint gonna be my first live thing"). Waits for his "go"; the steps left are in `GO_PUBLIC.md`.
**Answered (2026-12-13):** what is the public name? → "Hoop Question Builder" (owner: "yeah"). "Hoop Query" and "Hoop Ask" were dropped: hoopquery.com is a live NBA stats question site and hoopask.com is another business. A web search found nothing named "Hoop Question Builder"; hoopquestionbuilder.com not checked. "StatMuse" and "Muse" go nowhere in the name, the address, the logo or the page metatags (see the terms check below). The Vercel address becomes `hoop-question-builder.vercel.app` if it is free; if not, stop and ask the owner.
- The new name everywhere the site names itself (page title, header, share picture, address if he gets one). A short line in the footer: built by a fan, not connected to StatMuse, questions open on statmuse.com.
- First visit: one sentence saying what the site does and one example that fills itself in with a click. Nothing personal by default: no saved defaults of his, recent searches empty.
- "Report a problem" link (a Tally form, as rotationkit RK-11; the owner creates the form).
- Other sites line: keep only links that work for anyone; Hoop Rotations stays.
- Share picture and description for links posted on X / Reddit; a simple visit counter that is free and needs no cookie banner (report the options first if none is clearly free).
- No ads in this item: ads on Vercel need the paid plan (owner, 2026-11-24).
- Before the link is posted anywhere: the owner's steps and the StatMuse terms check are in `GO_PUBLIC.md` (moved there 2026-12-13; backlogkit BL-47 will show them).
- Vercel budget: public visitors spend the 1M requests a month shared by all his apps. The visit counter must show visits per day in one look, so a post that takes off is seen before the limit.
**Tests:** e2e: a first visit with empty storage shows the explanation and no recent searches; the name and the footer line; the report link.
