# Feature backlog — statmuse-builder

Planned work only, nothing built. Shipped items move to `BUILT.md` (rules: CLAUDE.md, "Feature backlog, built list and ideas").
Specs are written here from Claude chat. Item IDs are SM-1 and up: a new item takes the highest SM number written anywhere in this file (its Dropped line too) or in BUILT.md, plus 1, so no number is skipped (never reused; SM is this repo's prefix, unique across the owner's repos).
Items are grouped in batches (`**Batch:**` line, set in Claude chat): one Claude Code session builds one batch, top batch first (rules: CLAUDE.md, "Batches").
Dropped, never built, IDs not to be reused: SM-9 (2026-12-07, owner found the Team leaders switch and said it is fine as it is), SM-2 (the number was skipped on 2026-11-18 and was never an item).

## Ready

### SM-10 — The player suggestions open under the box, never over it
**In short:** When you type a player's name, the list of suggestions opens below the box, so you can still see what you typed.
**Batch:** A
From the owner, 2026-12-10, with a screenshot (typed "Y" in Player: the first suggestion, "Yang Hansen", sits where the
text box is, and the list runs down over the STAT, QUARTER, COURT, OPPONENT and VS PLAYER rows): "the suggestion box is
going over the actual text box here".
- The list starts right under the box's bottom edge, in every box that suggests (Player, Vs player, Opponent, team),
  at 1280 px and at 390 px.
- When there is no room under the box (phone, keyboard open), the list gets shorter and scrolls; it never moves up
  over the box.
**Tests:** e2e, desktop and phone: with the list open, the box's rectangle and the list's rectangle do not overlap, in
each box that suggests.

### SM-11 — "Other sites": a button for what ShotCreator used to show
**In short:** The "Other sites" row gets one more button, for a site that does what ShotCreator did before it shut down.
**Batch:** A
From the owner, 2026-12-10, with a screenshot of the row (Hoop Rotations, ESPN, Basketball-Reference, CraftedNBA,
NBA.com): "put like shotcreator crying emoji in here".
Blocked: ShotCreator is gone (owner, 2026-12-10: "the crying emoji is because its gone man"), so what did it show that you want back in this row: which numbers or picture, for a player or a team? Claude searched on 2026-12-10, did not find the site and does not know what it showed; with the answer Claude looks for a free site that still does it.
- Once a site is chosen: same button as the others (name, a few plain words, ↗), opening the current player's page there, and
  off with a plain reason when the site has no page for him (as CraftedNBA, SM-5).

### SM-12 — "Put on whiteboard": send the question to the gauntlet as a live stat card
**In short:** A new button copies the question you built, so one paste on the gauntlet's whiteboard makes a live table of those numbers.
**Batch:** B
From the owner, 2026-12-10 ("ok for everything then"), as part of the live stat card (gauntlet GT-35): he wants a
player's numbers on the whiteboard without pasting a dead screenshot, and he already builds the question here.
Blocked: waits for gauntlet GT-35
- A "Put on whiteboard" button in the question's row of buttons. It copies what gauntlet GT-35's report says its Stats
  widget reads (the player's ESPN id and name, the opponent, how many games, the stats picked).
- It is on only for questions the card can draw (a player, with or without an opponent, last N games or the season's
  games). For the others (quarters, "without player X", team leaders) it is off and says why in plain words: "The
  whiteboard card can't show this one yet."
- After the click a short line says what to do next: "Copied. Paste it on the whiteboard."
- Works at 390 px and 1280 px.
**Tests:** unit for what is copied and for which questions turn the button off; e2e desktop and phone; one `@live` test.

### SM-13 — Phone: filters first, Ask always at the bottom
**In short:** On a phone the Player box and the filters come first, and a slim bar stuck to the bottom always shows your question and the Ask StatMuse button.
**Batch:** C
From Claude chat, 2026-12-10 (owner: "put everything in and then ill check how it looks"). Seen at 390x844 on v0.27.0
with a player chosen: the question card, the bio and "Other sites" fill the whole first screen, the Player box and
every filter are under them, the page is about 3.2 screens tall, and Ask scrolls away once you go down to the filters.
- Under 640 px the order is: Player box and filters, then the question card (with bio and "Other sites"), then Recent.
- A bar fixed to the bottom of the screen: the question on one line (cut with "…" when long) and the Ask StatMuse
  button, same link as the card's. With no player or team chosen the bar is not shown.
- The bar hides while the keyboard is open and comes back when it closes. It never covers the last filter (the page
  gets bottom padding of the bar's height) and the version badge does not sit on top of it.
- Desktop (641 px and up) is unchanged.
**Tests:** e2e phone: with a player chosen, the Player box is in the first screen; after scrolling to the last filter
the bar's Ask link is in the viewport and has the same href as the card's; the bar is absent on the empty builder and
on desktop.

### SM-14 — Phone: bio and "Other sites" take far less room
**In short:** On a phone the player's draft, college and hometown fit on one line, and the "Other sites" buttons sit two per row.
**Batch:** C
From Claude chat, 2026-12-10. Seen at 390 px: the bio is three stacked lines and the five sites are one per row, about
half a screen together.
- Under 640 px the bio is one line of text, parts split by " · " (wraps to a second line when it must). Its link and
  its ⓘ keep working, with 44 px tap targets.
- Under 640 px each site button shows the site's name and ↗ only (no describing words), two per row. Hoop Rotations
  stays first and in the accent colour.
- Desktop is unchanged.
**Tests:** e2e phone: with LeBron James chosen, the bio block is at most two lines tall and the sites block is at most
three rows tall; every site link keeps its desktop href; tap targets stay 44 px or more.

### SM-15 — Phone: one Share button, one row of actions
**In short:** On a phone one Share button opens Android's share menu with your question and its link, and the action buttons fit in one row.
**Batch:** C
From Claude chat, 2026-12-10. Seen at 390 px: Copy question, Copy link and Clear all take two rows; the app does not
use the phone's share menu.
- Under 640 px, when the browser has `navigator.share`: a "Share" button replaces "Copy question" and "Copy link". It
  shares the question as the text and the StatMuse link as the url. Closing the share menu is not an error and shows
  nothing.
- Without `navigator.share` the two copy buttons stay as they are.
- Under 640 px the action buttons (Share, Swap players when it shows, Clear all, and later SM-12's button) sit in one
  row, wrapping only when four are showing.
- Desktop is unchanged.
**Tests:** unit for what is shared; e2e phone with `navigator.share` stubbed: Share is there, the copy buttons are not,
the stub gets the question and the link; e2e phone without it: the copy buttons are there; desktop keeps the copy buttons.

### SM-16 — Phone: no link text above the Ask button
**In short:** On a phone the long statmuse.com address under your question is hidden, since the button right under it opens that same address.
**Batch:** C
From Claude chat, 2026-12-10. Seen at 390 px: the address takes two lines of small text between the question and the button.
- Under 640 px the address line is not shown. Desktop is unchanged.
**Tests:** e2e phone: the address line is not visible; desktop: it is.

### SM-17 — Install on the phone's home screen as an app
**In short:** "Add to Home screen" on Android gives a real app icon that opens the builder full screen, without the browser's bars.
**Batch:** D
From Claude chat, 2026-12-10. The site has no web app manifest (only `favicon.svg`), so today the home-screen icon is a
browser shortcut.
- A web app manifest: name "StatMuse Builder", short name "StatMuse", `display: standalone`, start at `/`, the
  theme's dark background as `background_color` and `theme_color`, PNG icons 192 and 512 plus a maskable 512, drawn
  from the favicon. `index.html` links it and sets `theme-color`.
- No service worker and no offline mode (the app needs StatMuse anyway).
- Links to StatMuse and the other sites keep opening outside the app, as now.
**Tests:** e2e: `/manifest.webmanifest` answers 200 with those fields and every icon file it lists answers 200.
By hand (cannot be automated): on the Android phone, Chrome menu > "Add to Home screen" / "Install app", then open it
from the icon.

### SM-18 — Phone: Recent and Pinned one tap away
**In short:** On a phone a "Recent" button in the top bar opens your Recent and Pinned lists right away, so you don't scroll to the bottom of the page for them.
**Batch:** D
From Claude chat, 2026-12-10. Under 1100 px Recent sits below the whole builder, about three screens down on a phone.
- Under 640 px the header gets a "Recent" button (icon and word, same style as the header's other places), left of
  the gear. A tap scrolls the page to the Recent heading; the heading ends at the top of the screen, under the header.
- Shown only when Recent or Pinned has something in it. Desktop is unchanged.
**Tests:** e2e phone: with entries saved, a tap on Recent puts the Recent heading in the viewport; with none, the
button is absent; the header still fits 390 px with no sideways scroll.

### SM-19 — Phone keyboard: names typed the easy way
**In short:** When you type a player's name on a phone, the keyboard starts each word with a capital, does not autocorrect names, and its Enter key says "Done".
**Batch:** D
From Claude chat, 2026-12-10. The name boxes set only `autoComplete="off"` and `spellCheck={false}`.
- Player, Vs player, Without and the team boxes get `autoCapitalize="words"`, `autoCorrect="off"` and
  `enterKeyHint="done"`. What Enter does is unchanged.
**Tests:** e2e: each of those boxes has the three attributes.
