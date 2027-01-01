import { mkdirSync } from 'node:fs'

import { payPart, payText } from './pay.js'
import { cacheAssets, devices, expect, test, type Browser, type Page, type TestInfo } from './test.js'
import { expectEveryListUnderItsBox } from './listPlace.js'
import { expectHeightsAtMost, expectRowsLinedUp, fieldBoxes, showEveryRow } from './rowLayout.js'

/**
 * SM-1: the site on a phone. Runs only in the `phone` project
 * (playwright.config.ts: Pixel 7 at 390x844 with touch), so every action
 * here is a tap. The desktop suite (builder.spec.ts, defaults.spec.ts) runs
 * unchanged in the `chromium` project.
 */

test.beforeEach(async ({ context, page }) => {
  // SM-26: ages are worked out on the day; the tests' day is fixed.
  await page.clock.setFixedTime(new Date('2026-12-17T12:00:00'))
  await context.route('https://www.statmuse.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<title>stub</title>' }),
  )
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
})

const group = (page: Page, name: string) => page.getByRole('group', { name, exact: true })
/** A place tab in the header (Player, Team leaders). */
const place = (page: Page, name: string) => page.getByTestId('where-tabs').getByRole('button', { name, exact: true })
const chip = (page: Page, groupName: string, name: string) => group(page, groupName).getByRole('button', { name, exact: true })
const playerBox = (page: Page) => page.getByRole('combobox', { name: 'Player', exact: true })
const playerList = (page: Page) => page.getByRole('listbox', { name: 'Players and teams', exact: true })
const teamsList = (page: Page) => page.getByRole('listbox', { name: 'Teams', exact: true })
/** The question card's Ask (the phone's Ask bar has one too, SM-13). */
const askLink = (page: Page) => page.getByRole('region', { name: 'Your question' }).getByRole('link', { name: /Ask StatMuse/ })
const askBar = (page: Page) => page.getByTestId('ask-bar')
const question = (page: Page) => page.getByTestId('question')
const recent = (page: Page) => page.getByTestId('recent')

const entry = (i: number) => ({
  question: `Player ${i} points last 10 games`,
  query: { mode: 'player', view: 'averages', player: `Player ${i}`, stat: 'points', period: 'last 10 games' },
})

/**
 * No sideways scroll on the page or in any column, and nothing sticks out
 * past the right edge. Also saves a screenshot of the state as an artifact.
 */
async function expectFits(page: Page, testInfo: TestInfo, state: string) {
  const problems = await page.evaluate(() => {
    const found: string[] = []
    const doc = document.documentElement
    if (doc.scrollWidth > doc.clientWidth) found.push(`page scrolls sideways: ${doc.scrollWidth} > ${doc.clientWidth}`)
    for (const el of document.querySelectorAll('main, aside, aside ul, #root > div > div, [role="listbox"]:not([hidden])')) {
      if (el.scrollWidth > el.clientWidth) found.push(`${el.tagName}.${el.className} scrolls sideways`)
    }
    for (const el of document.querySelectorAll('button, a, input, [role="option"], [role="listbox"]:not([hidden]), [role="tooltip"]')) {
      const box = el.getBoundingClientRect()
      if (box.width === 0) continue
      if (box.left < -0.5 || box.right > doc.clientWidth + 0.5) found.push(`outside the screen: ${el.getAttribute('aria-label') || el.textContent?.trim()}`)
    }
    return found
  })
  await testInfo.attach(`phone-${state}`, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' })
  expect(problems, state).toEqual([])
}

test('every state fits a 390px screen with no sideways scroll', async ({ page }, testInfo) => {
  expect(page.viewportSize()).toEqual({ width: 390, height: 844 })
  await expectFits(page, testInfo, 'empty-builder')

  // Filters chosen: the busiest question, the warning, every ✕ showing.
  await playerBox(page).fill('Shai Gilgeous-Alexander')
  for (const [row, name] of [['Stat', '3PA'], ['Quarter', '2nd half'], ['Court', 'Away'], ['Result', 'Losses'], ['Period', 'Last season']]) {
    await chip(page, row!, name!).tap()
  }
  await page.getByRole('combobox', { name: 'Vs player' }).fill('Victor Wembanyama')
  await page.getByRole('combobox', { name: 'With', exact: true }).fill('Chet Holmgren')
  await page.getByRole('combobox', { name: 'Without' }).fill('Jalen Williams')
  await page.getByRole('combobox', { name: 'Opponent' }).fill('trail')
  await page.getByRole('combobox', { name: 'Opponent' }).press('Enter')
  await page.getByRole('combobox', { name: 'Opponent' }).blur()
  await expect(page.getByTestId('filter-warning')).toBeVisible()
  await expectFits(page, testInfo, 'filters-chosen')

  // Autocomplete open, in the Player box and in the Opponent box.
  await playerBox(page).fill('')
  await playerBox(page).fill('ja')
  await expect(playerList(page)).toBeVisible()
  await expectFits(page, testInfo, 'player-autocomplete')
  await playerBox(page).blur()
  await page.getByRole('button', { name: 'Show all teams' }).tap()
  await expect(teamsList(page)).toBeVisible()
  await expectFits(page, testInfo, 'opponent-dropdown')

  // The defaults popover.
  await page.getByRole('button', { name: 'Default selections' }).tap()
  await expect(page.getByRole('button', { name: 'Set current selection as default' })).toBeVisible()
  await expectFits(page, testInfo, 'defaults-popover')
})

test('the Recent list fits, with full Pinned', async ({ page }, testInfo) => {
  await page.evaluate(
    ([recentList, pinnedList]) => {
      localStorage.setItem('smb.recent', JSON.stringify(recentList))
      localStorage.setItem('smb.pinned', JSON.stringify(pinnedList))
    },
    [Array.from({ length: 12 }, (_, i) => entry(i)), Array.from({ length: 12 }, (_, i) => entry(100 + i))],
  )
  await page.reload()
  const last = recent(page).getByRole('listitem').last()
  await last.scrollIntoViewIfNeeded()
  await expect(last).toBeInViewport({ ratio: 0.99 })
  await expectFits(page, testInfo, 'recent-list')
})

test('SM-34: View more opens the History page; it fits, filters, and Back returns', { tag: '@live' }, async ({ page }, testInfo) => {
  await page.evaluate((list) => localStorage.setItem('smb.recent', JSON.stringify(list)), Array.from({ length: 20 }, (_, i) => ({ ...entry(i), at: new Date('2026-12-17T10:00:00').getTime() - i * 60_000 })))
  await page.reload()
  await expect(recent(page).getByRole('link')).toHaveCount(12)
  const more = page.getByRole('button', { name: 'View more', exact: true })
  await more.scrollIntoViewIfNeeded()
  await more.tap()
  const history = page.getByTestId('history')
  await expect(history.getByRole('heading', { level: 3 })).toHaveText(['Today'])
  await expect(history.getByRole('link')).toHaveCount(20)
  // No Ask bar and no Recent button over the page.
  await expect(askBar(page)).toHaveCount(0)
  await expect(page.getByTestId('go-recent')).toHaveCount(0)
  await expectFits(page, testInfo, 'history')
  const last = history.getByRole('listitem').last()
  await last.scrollIntoViewIfNeeded()
  await expect(last).toBeInViewport({ ratio: 0.99 })

  await page.getByRole('searchbox', { name: 'Filter your searches' }).fill('player 17')
  await expect(history.getByRole('link')).toHaveText(['Player 17 points last 10 games'])
  await history.getByRole('button', { name: 'Edit' }).tap()
  await expect(question(page)).toHaveText('Player 17 points last 10 games')
  await page.goBack()
  await page.getByRole('button', { name: '← Back' }).tap()
  await expect(recent(page)).toBeVisible()
})

test('dropdowns stay on screen and above the bottom edge', async ({ page }) => {
  // The Opponent box is low on the screen once scrolled to: its list must
  // still be wholly visible, above or below the box.
  const box = page.getByRole('combobox', { name: 'Opponent' })
  await box.scrollIntoViewIfNeeded()
  await page.getByRole('button', { name: 'Show all teams' }).tap()
  const list = (await teamsList(page).boundingBox())!
  const input = (await box.boundingBox())!
  const view = await page.evaluate(() => ({ h: window.visualViewport?.height ?? innerHeight, w: innerWidth }))
  expect(list.y).toBeGreaterThanOrEqual(0)
  expect(list.y + list.height).toBeLessThanOrEqual(view.h)
  expect(list.x + list.width).toBeLessThanOrEqual(view.w)
  expect(list.y >= input.y + input.height || list.y + list.height <= input.y).toBe(true)
  // A tap on an option lands.
  await teamsList(page).getByRole('option', { name: 'Celtics' }).tap()
  await expect(page.getByRole('list', { name: 'Picked for Opponent' })).toHaveText('Celtics✕')
})

test('tap targets are finger-sized', async ({ page }) => {
  await playerBox(page).fill('LeBron James')
  await playerBox(page).blur()
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('button, a, input')]
      // The version badge is small and muted by design (it covers nothing).
      .filter((el) => el.getAttribute('data-testid') !== 'site-version')
      .map((el) => ({ name: el.getAttribute('aria-label') || el.textContent?.trim() || el.id, box: el.getBoundingClientRect() }))
      .filter(({ box }) => box.width > 0 && (box.height < 44 || box.width < 44))
      .map(({ name, box }) => `${name}: ${Math.round(box.width)}x${Math.round(box.height)}`),
  )
  expect(small).toEqual([])
  // Suggestion rows too.
  await playerBox(page).fill('ja')
  const rows = await playerList(page).getByRole('option').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))
  for (const height of rows) expect(height).toBeGreaterThanOrEqual(44)
})

test('the back-to-back preset works with a tap', async ({ page }) => {
  await playerBox(page).fill('LeBron James')
  await chip(page, 'Back-to-back', '2nd night').tap()
  await expect(page.getByTestId('question')).toHaveText('LeBron James stats on the second night of a back to back')
})

// ---- SM-13: filters first, Ask always at the bottom ----

test('SM-13: the Player box comes first and the Ask bar stays on screen', { tag: '@live' }, async ({ page }, testInfo) => {
  // The empty builder: nothing to ask, no bar; the Player box is on the first screen.
  await expect(playerBox(page)).toBeInViewport({ ratio: 1 })
  await expect(askBar(page)).toHaveCount(0)

  await playerBox(page).fill('LeBron James')
  // The keyboard is up while the box has the focus: no bar.
  await expect(askBar(page)).toHaveCount(0)
  await playerBox(page).blur()
  await expect(askBar(page)).toBeVisible()
  await expect(playerBox(page)).toBeInViewport({ ratio: 1 })
  // The card is under the filters.
  const card = (await page.getByRole('region', { name: 'Your question' }).boundingBox())!
  const lastFilter = page.getByTestId('filter-row').last()
  expect(card.y).toBeGreaterThan((await lastFilter.boundingBox())!.y)

  // Down at the last filter: the bar's Ask is on screen, same link as the card's, and the filter is not under the bar.
  await lastFilter.scrollIntoViewIfNeeded()
  const barAsk = askBar(page).getByRole('link', { name: /Ask StatMuse/ })
  await expect(barAsk).toBeInViewport({ ratio: 1 })
  expect(await barAsk.getAttribute('href')).toBe(await askLink(page).getAttribute('href'))
  await expect(askBar(page)).toContainText('LeBron James stats')
  const bar = (await askBar(page).boundingBox())!
  const filter = (await lastFilter.boundingBox())!
  expect(filter.y + filter.height).toBeLessThanOrEqual(bar.y + 0.5)
  // The bar sits on the bottom edge; the version label is above it, not on it.
  expect(Math.round(bar.y + bar.height)).toBe(844)
  const badge = (await page.getByTestId('site-version').boundingBox())!
  expect(badge.y + badge.height).toBeLessThanOrEqual(bar.y + 0.5)
  await expectFits(page, testInfo, 'ask-bar')

  // A long question is cut to one line.
  await chip(page, 'Quarter', '2nd half').tap()
  await chip(page, 'Court', 'Away').tap()
  await chip(page, 'Result', 'Losses').tap()
  const text = askBar(page).locator('p')
  expect(await text.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
  expect((await text.boundingBox())!.height).toBeLessThan(30)

  // Ask from the bar opens StatMuse and saves to Recent, like the card's.
  const popup = page.waitForEvent('popup')
  await barAsk.tap()
  expect((await popup).url()).toBe(await askLink(page).getAttribute('href'))
  await expect(recent(page).getByRole('link')).toHaveCount(1)
})

test('SM-13: the bar hides while typing in the Last N box too', async ({ page }) => {
  await playerBox(page).fill('LeBron James')
  await playerBox(page).blur()
  await expect(askBar(page)).toBeVisible()
  await page.getByRole('spinbutton', { name: 'Last N games' }).tap()
  await expect(askBar(page)).toHaveCount(0)
  await page.getByText('Your question').tap()
  await expect(askBar(page)).toBeVisible()
})

test('tooltips with information open on tap and close on a tap outside', async ({ page }) => {
  // The version badge: commit and build time.
  const badge = page.getByTestId('site-version')
  await badge.tap()
  const tip = page.getByRole('tooltip')
  await expect(tip).toHaveText(/^Version \d+\.\d+\.\d+ · commit [0-9a-f]{7}/)
  await expect(tip).toBeInViewport({ ratio: 1 })
  await page.getByText('Your question').tap()
  await expect(tip).toHaveCount(0)

  // A full Pinned list: tapping ☆ says why nothing happens.
  await page.evaluate(
    ([recentList, pinnedList]) => {
      localStorage.setItem('smb.recent', JSON.stringify(recentList))
      localStorage.setItem('smb.pinned', JSON.stringify(pinnedList))
    },
    [[entry(1)], Array.from({ length: 12 }, (_, i) => entry(100 + i))],
  )
  await page.reload()
  const star = recent(page).getByRole('button', { name: /^Pin / })
  await star.scrollIntoViewIfNeeded()
  await star.tap({ force: true }) // aria-disabled: Playwright waits for "enabled", a finger does not
  await expect(page.getByRole('tooltip')).toHaveText('Pinned is full (12)')
  await expect(page.getByRole('tooltip')).toBeInViewport({ ratio: 1 })
  await expect(recent(page).getByRole('listitem')).toHaveCount(1)
  await star.tap({ force: true }) // aria-disabled: Playwright waits for "enabled", a finger does not
  await expect(page.getByRole('tooltip')).toHaveCount(0)
})

/** The same choices by tap (phone) or click (desktop); returns the Ask link. */
async function buildQuestion(page: Page, press: 'tap' | 'click'): Promise<string> {
  await playerBox(page)[press]()
  await playerBox(page).pressSequentially('jayson t')
  await playerList(page).getByRole('option', { name: 'Jayson Tatum' })[press]()
  await chip(page, 'Stat', 'Points')[press]()
  await chip(page, 'Quarter', 'Q4')[press]()
  await chip(page, 'Court', 'Home')[press]()
  await chip(page, 'Result', 'Wins')[press]()
  await page.getByRole('button', { name: 'Show all teams' })[press]()
  await teamsList(page).getByRole('option', { name: 'Lakers' })[press]()
  await chip(page, 'Period', 'Last 10')[press]()
  await expect(page.getByTestId('question')).toHaveText('Jayson Tatum points in the 4th quarter at home vs Lakers in wins last 10 games')
  return (await askLink(page).getAttribute('href')) ?? ''
}

async function desktopUrl(browser: Browser, origin: string): Promise<string> {
  const context = await browser.newContext({ ...devices['Desktop Chrome'] })
  await cacheAssets(context)
  try {
    const page = await context.newPage()
    await page.goto(origin)
    return await buildQuestion(page, 'click')
  } finally {
    await context.close()
  }
}

test('a question built by tapping gives the same StatMuse link as on desktop', { tag: '@live' }, async ({ page, browser }) => {
  const phone = await buildQuestion(page, 'tap')
  expect(phone).toBe('https://www.statmuse.com/nba/ask/jayson-tatum-points-in-the-4th-quarter-at-home-vs-lakers-in-wins-last-10-games')
  expect(await desktopUrl(browser, new URL('/', page.url()).href)).toBe(phone)

  // Ask works from a tap: opens StatMuse in a new tab and saves to Recent.
  const popup = page.waitForEvent('popup')
  await askLink(page).tap()
  expect((await popup).url()).toBe(phone)
  await expect(recent(page).getByRole('link')).toHaveText(['Jayson Tatum points in the 4th quarter at home vs Lakers in wins last 10 games'])
})

// ---- The header on a phone: one line ----

const PHONE_PAGES: [name: string, url: string][] = [
  ['Player, empty', '/'],
  ['Player, game by game', '/?view=gamelog&player=Shai+Gilgeous-Alexander&stat=points'],
  ['Player, best game', '/?view=best&player=Shai+Gilgeous-Alexander&stat=points'],
  ['Player, season highs', '/?view=season&player=Shai+Gilgeous-Alexander&stat=points'],
  ['Team leaders', '/?mode=leaders&team=Trail+Blazers&stat=assists'],
  ['League leaders', '/?mode=leaders&team=NBA'],
]

test('the header fits at 390px on every main page: all places visible, nothing in a hidden menu', { tag: '@live' }, async ({ page }, testInfo) => {
  for (const [name, url] of PHONE_PAGES) {
    await page.goto(url)
    await page.evaluate(() => document.fonts.ready)
    const header = page.getByTestId('top-bar')
    const box = (await header.boundingBox())!
    // Same place, same size, on every page.
    expect([box.x, box.y, box.width, box.height], name).toEqual([0, 0, 390, 59])
    expect(await header.evaluate((el) => el.scrollWidth), name).toBeLessThanOrEqual(390)
    for (const tab of ['Player', 'Team leaders']) {
      await expect(place(page, tab), name).toBeInViewport({ ratio: 1 })
      // Icon with its label under it.
      await expect(place(page, tab).locator('svg'), name).toBeVisible()
      await expect(place(page, tab), name).toHaveText(tab)
    }
    // No breadcrumb and no search button.
    await expect(page.getByTestId('breadcrumb'), name).toHaveCount(0)
    await expect(page.getByTestId('go-anywhere'), name).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Default selections' }), name).toBeInViewport({ ratio: 1 })
    await expect(page.getByTestId('page-history'), name).toHaveCount(0)
    // No hamburger: nothing in the header opens a hidden menu of places.
    await expect(header.getByRole('button', { name: /menu/i }), name).toHaveCount(0)
    await expectFits(page, testInfo, `header-${name}`)

    // Still on top after the page under it scrolls.
    await page.locator('main').evaluate((el) => el.parentElement!.scrollTo(0, 600))
    expect((await header.boundingBox())!, name).toEqual(box)
    await expect(header, name).toBeInViewport({ ratio: 1 })
  }
})

test('the header works by tap: places, back', async ({ page }) => {
  await playerBox(page).fill('LeBron James')
  await playerBox(page).blur()
  await place(page, 'Team leaders').tap()
  await expect(place(page, 'Team leaders')).toHaveAttribute('aria-current', 'page')
  await expect(page).toHaveURL(/mode=leaders/)
  await page.getByRole('button', { name: 'Show the team list' }).tap()
  await page.getByRole('listbox', { name: 'Leader teams' }).getByRole('option', { name: 'Celtics', exact: true }).tap()
  await expect(page.getByTestId('question')).toHaveText('Celtics points leaders')
  await place(page, 'Player').tap()
  await expect(page.getByTestId('question')).toHaveText('LeBron James points')

  // Every header button is finger-sized.
  for (const button of await page.getByTestId('top-bar').getByRole('button').all()) {
    const box = (await button.boundingBox())!
    expect(box.height).toBeGreaterThanOrEqual(44)
    expect(box.width).toBeGreaterThanOrEqual(44)
  }

  // The phone's own Back, twice: the leaders page, then where it started.
  await page.goBack()
  await expect(page.getByTestId('question')).toHaveText('Celtics points leaders')
  await page.goBack()
  await expect(page.getByTestId('question')).toHaveText('LeBron James stats')
})

test('build report: a screenshot of each main page (390px)', async ({ page }) => {
  test.skip(!!process.env.BASE_URL, 'screenshots are for the local build report')
  const dir = 'test-output/sm6'
  mkdirSync(dir, { recursive: true })
  for (const [name, url] of PHONE_PAGES) {
    await page.goto(url)
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: `${dir}/phone-${name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.png` })
  }
})

// ---- SM-31: the TEAMS line in the details on a phone ----

test('SM-31: the TEAMS rows fit inside the screen', async ({ page }, testInfo) => {
  await playerBox(page).fill('Kyle Anderson')
  await playerBox(page).blur()
  await page.getByRole('button', { name: 'More about where Kyle Anderson comes from' }).tap()
  const stints = page.getByTestId('bio-details').getByTestId('bio-stint')
  await expect(stints.first()).toContainText('San Antonio Spurs, 2014-15 to 2017-18: drafted (round 1, pick 30).')
  expect(await stints.count()).toBeGreaterThan(3)
  for (const row of await stints.all()) {
    const box = (await row.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(390)
  }
  await expectFits(page, testInfo, 'background-teams')
})

// ---- SM-33: the hometown links on a phone ----

test('SM-33: the hometown links are finger-sized and inside the screen', async ({ page }, testInfo) => {
  await playerBox(page).fill('Jalen Brunson')
  await playerBox(page).blur()
  await page.getByRole('button', { name: 'More about where Jalen Brunson comes from' }).tap()
  // SM-47: the box says how old the data is, on a phone too.
  await expect(page.getByTestId('bio-details')).toContainText(/Data from \d{1,2} [A-Z][a-z]{2}\./)
  const links = page.getByTestId('bio-details').getByTestId('bio-home-link')
  await expect(links).toHaveCount(3)
  for (const link of await links.all()) {
    const box = (await link.boundingBox())!
    expect(box.height).toBeGreaterThanOrEqual(44)
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(390)
  }
  await expectFits(page, testInfo, 'background-hometown')
})

// ---- SM-48: does he have kids, on a phone ----

test('SM-48: the Kids choices and the search are finger-sized, and a tap saves', async ({ page }, testInfo) => {
  await playerBox(page).fill('Jalen Brunson')
  await playerBox(page).blur()
  const more = page.getByRole('button', { name: 'More about where Jalen Brunson comes from' })
  await more.tap()
  const kids = page.getByTestId('bio-kids')
  await kids.getByRole('button', { name: 'yes' }).tap()
  for (const target of [...(await kids.getByRole('button').all()), kids.getByRole('link')]) {
    const box = (await target.boundingBox())!
    expect(box.height).toBeGreaterThanOrEqual(44)
    expect(box.width).toBeGreaterThanOrEqual(44)
    expect(box.x + box.width).toBeLessThanOrEqual(390)
  }
  await expectFits(page, testInfo, 'background-kids')
  await page.reload()
  await more.tap()
  await expect(kids.getByRole('button', { pressed: true })).toHaveText('yes')
})

// ---- SM-32: every trade and signing, on a phone ----

test('SM-32: the trades and signings link is finger-sized and inside the screen', async ({ page }, testInfo) => {
  await playerBox(page).fill('Fred VanVleet')
  await playerBox(page).blur()
  await page.getByRole('button', { name: 'More about where Fred VanVleet comes from' }).tap()
  const link = page.getByTestId('bio-details').getByTestId('bio-moves').getByRole('link')
  await expect(link).toHaveAttribute('href', 'https://www.basketball-reference.com/players/v/vanvlfr01.html#all_transactions')
  const box = (await link.boundingBox())!
  expect(box.height).toBeGreaterThanOrEqual(44)
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(390)
  await expectFits(page, testInfo, 'background-moves')
})

// ---- SM-4: the draft, college and hometown line on a phone ----

test('the background line fits and works by tap', async ({ page }, testInfo) => {
  await playerBox(page).fill('Jalen Brunson')
  await playerBox(page).blur()
  const line = page.getByTestId('bio-line')
  // SM-14: parts side by side, split by dots, wrapping whole when they must.
  // His draft part alone is most of a line, and his pay is a link too (SM-43):
  // four rows with something to tap or his hometown.
  // SM-26: on a phone nothing is given up; the parts wrap instead.
  await expect(line).toHaveText(`NYK·30·born 31 Aug 1996·9th year${payPart('Jalen Brunson')}·Draft 2018, round 2, pick 33 (DAL) ↗·Villanova 2015-18 ↗·New Brunswick, NJ`)
  await expect(line.getByText('·').first()).toBeVisible()
  const tops = await line.locator('a, [data-testid="bio-home"]').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)))
  expect(new Set(tops).size).toBeLessThanOrEqual(4)
  await line.scrollIntoViewIfNeeded()
  await expectFits(page, testInfo, 'background-line')
  // Both links are finger-sized.
  for (const part of ['bio-draft', 'bio-college']) {
    const box = (await page.getByTestId(part).boundingBox())!
    expect(box.height, part).toBeGreaterThanOrEqual(44)
    expect(box.width, part).toBeGreaterThanOrEqual(44)
  }

  // No hover on a phone: a tap on the button shows the details, inside the screen.
  const more = page.getByRole('button', { name: 'More about where Jalen Brunson comes from' })
  await expect(page.getByTestId('bio-details')).toHaveCount(0)
  await more.tap()
  const details = page.getByTestId('bio-details')
  await expect(details).toContainText('2018: round 2, pick 33, by the Dallas Mavericks.')
  await expect(details).toContainText('Villanova, 2017-18: 18.9 points, 3.1 rebounds, 4.6 assists a game.')
  await expect(details).toContainText('New Brunswick, NJ.')
  const box = (await details.boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(390)
  await expectFits(page, testInfo, 'background-details')
  for (const link of await details.getByRole('link').all()) expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  // A tap outside closes it; a second tap on the button does too.
  await page.getByText('Your question').tap()
  await expect(details).toHaveCount(0)
  await more.tap()
  await expect(details).toBeVisible()
  await more.tap()
  await expect(details).toHaveCount(0)
})

// ---- SM-5: the "Other sites" buttons on a phone ----

test('the other-sites buttons fit, are finger-sized, and open in a new tab', async ({ page, context }, testInfo) => {
  await context.route(/espn\.com|basketball-reference\.com|craftednba\.com/, (route) => route.fulfill({ contentType: 'text/html', body: '<title>stub</title>' }))
  await playerBox(page).fill('Shai Gilgeous-Alexander')
  await playerBox(page).blur()
  const sites = page.getByRole('group', { name: 'Other sites', exact: true })
  await expect(sites.getByRole('link')).toHaveCount(10)
  await sites.scrollIntoViewIfNeeded()
  await expectFits(page, testInfo, 'other-sites')
  for (const link of await sites.getByRole('link').all()) {
    const box = (await link.boundingBox())!
    expect(box.height).toBeGreaterThanOrEqual(44)
    expect(box.width).toBeGreaterThanOrEqual(44)
  }
  // SM-44: the one button that keeps its small word on a phone, next to the other Basketball-Reference one.
  await expect(page.getByTestId('site-trades').getByText('Trades')).toBeVisible()
  await expect(page.getByTestId('site-bbref').getByText('Whole career')).toBeHidden()
  // A tap opens the site in a new tab; this page stays.
  const popup = page.waitForEvent('popup')
  await page.getByTestId('site-espn').tap()
  expect((await popup).url()).toMatch(/^https:\/\/www\.espn\.com\/nba\/player\/splits\/_\/id\/\d+$/)
  await expect(page.getByTestId('question')).toHaveText('Shai Gilgeous-Alexander stats')

  // A team: six buttons, no Trades.
  await place(page, 'Team leaders').tap()
  await page.getByRole('button', { name: 'Show the team list' }).tap()
  await page.getByRole('listbox', { name: 'Leader teams' }).getByRole('option', { name: 'Trail Blazers' }).tap()
  await expect(sites.getByRole('link')).toHaveText(['Hoop RotationsWhen they play↗', 'Hoops JunkieLineups, pay↗', 'PropsMadnessProps research↗', 'ESPNWhole team↗', 'Basketball-ReferenceTeam season↗', 'NBA.comPotential assists↗'])
  await expectFits(page, testInfo, 'other-sites-team')
})

// ---- SM-14: bio and Other sites take less room ----

test('SM-14: the bio is four lines at most and the site buttons sit two per row', { tag: '@live' }, async ({ page, browser }, testInfo) => {
  await playerBox(page).fill('LeBron James')
  await playerBox(page).blur()
  const line = page.getByTestId('bio-line')
  await expect(line).toContainText('·')
  // At most four lines of finger-sized (44px) parts: on a phone the line wraps
  // rather than give anything up. With his birthday (SM-41) he takes three on
  // Windows with 8px to spare, and four on GitHub's Linux.
  expect((await line.boundingBox())!.height).toBeLessThanOrEqual(4 * 44 + 1)
  for (const part of ['bio-draft', 'bio-home']) {
    const box = (await page.getByTestId(part).boundingBox())!
    expect(box.height, part).toBeGreaterThanOrEqual(44)
  }
  const more = page.getByRole('button', { name: 'More about where LeBron James comes from' })
  expect((await more.boundingBox())!.height).toBeGreaterThanOrEqual(44)

  // The sites: name and arrow only, two per row, five rows at most
  // (ten buttons since SM-44).
  const sites = page.getByRole('group', { name: 'Other sites', exact: true })
  const links = sites.getByRole('link')
  await expect(links).toHaveCount(10)
  await sites.scrollIntoViewIfNeeded()
  await expectFits(page, testInfo, 'sm14-bio-and-sites')
  await expect(links.first()).toHaveAccessibleName('Hoop Rotations')
  await expect(sites.locator('a span:nth-child(2)').first()).toBeHidden()
  const boxes = await links.evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map(({ x, y, width, height }) => ({ x, y, width, height })))
  expect(new Set(boxes.map((b) => Math.round(b.y))).size).toBeLessThanOrEqual(5)
  expect(Math.round(boxes[0]!.y)).toBe(Math.round(boxes[1]!.y))
  for (const box of boxes) {
    expect(box.height).toBeGreaterThanOrEqual(44)
    expect(box.width).toBeGreaterThanOrEqual(44)
  }
  // Hoop Rotations first, in the accent colour.
  await expect(links.first()).toHaveAttribute('data-testid', 'site-rotations')
  const accent = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim())
  const nameColor = await page.getByTestId('site-rotations').locator('span').first().evaluate((el) => getComputedStyle(el).color)
  expect(await page.evaluate(([a, b]) => {
    const probe = document.createElement('i')
    probe.style.color = a!
    document.body.append(probe)
    const same = getComputedStyle(probe).color === b
    probe.remove()
    return same
  }, [accent, nameColor])).toBe(true)

  // Every site link goes where it goes on desktop.
  const phoneHrefs = await links.evaluateAll((els) => els.map((el) => el.getAttribute('href')))
  const context = await browser.newContext({ ...devices['Desktop Chrome'] })
  await cacheAssets(context)
  try {
    const desktop = await context.newPage()
    await desktop.goto(new URL('/?player=LeBron+James', page.url()).href)
    const desktopLinks = desktop.getByRole('group', { name: 'Other sites', exact: true }).getByRole('link')
    await expect(desktopLinks).toHaveCount(10)
    // Waits for his record: until it loads, ESPN is a search and two links have no address yet.
    await expect.poll(() => desktopLinks.evaluateAll((els) => els.map((el) => el.getAttribute('href')))).toEqual(phoneHrefs)
  } finally {
    await context.close()
  }
})

// ---- SM-15: one Share button, one row of actions ----

/** Gives the page a share menu that records what it gets (or says the menu was closed). */
async function stubShare(page: Page, outcome: 'shared' | 'closed' = 'shared') {
  await page.addInitScript((closed) => {
    const shared: ShareData[] = []
    Object.assign(window, { shared })
    Navigator.prototype.share = (data?: ShareData) => {
      shared.push(data!)
      return closed ? Promise.reject(new DOMException('Share canceled', 'AbortError')) : Promise.resolve()
    }
  }, outcome === 'closed')
  await page.reload()
}

const actionNames = (page: Page) => page.getByRole('region', { name: 'Your question' }).locator('button:not([aria-label])')

test('SM-15: with a share menu, one Share button sends the question and its link', { tag: '@live' }, async ({ page }, testInfo) => {
  await stubShare(page)
  await playerBox(page).fill('Jayson Tatum')
  await page.getByRole('combobox', { name: 'Vs player' }).fill('LeBron James')
  await page.getByRole('combobox', { name: 'Vs player' }).blur()
  await expect(page.getByRole('button', { name: 'Copy question' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Copy link' })).toHaveCount(0)
  await expect(actionNames(page)).toHaveText(['Share', 'Clear all', '⇄ Swap', 'Put on whiteboard'])
  // Under Ask, in two rows at most (SM-12 added a fourth button, so they wrap).
  const tops = await actionNames(page).evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)))
  expect(new Set(tops).size).toBeLessThanOrEqual(2)
  expect(Math.min(...tops)).toBeGreaterThan((await askLink(page).boundingBox())!.y)
  await page.getByRole('button', { name: 'Share', exact: true }).scrollIntoViewIfNeeded()
  await expectFits(page, testInfo, 'sm15-share')

  await page.getByRole('button', { name: 'Share', exact: true }).tap()
  const href = await askLink(page).getAttribute('href')
  expect(await page.evaluate(() => (window as unknown as { shared: ShareData[] }).shared)).toEqual([
    { text: 'Jayson Tatum stats vs LeBron James', url: href },
  ])
})

test('SM-15: the action rows have room to spare, so a slightly wider font keeps them on two rows', async ({ page }) => {
  // CI on Linux failed the two-rows check while Windows passed: Linux rounds
  // glyph widths up (e.g. "Clear all" is 67px there, 65px here), and the first
  // row (Share, Clear all, Swap players) used to fill its line to the pixel.
  // Each row's buttons at their own width, plus the gaps, must leave >= 12px.
  await stubShare(page)
  await playerBox(page).fill('Jayson Tatum')
  await page.getByRole('combobox', { name: 'Vs player' }).fill('LeBron James')
  await page.getByRole('combobox', { name: 'Vs player' }).blur()
  await expect(actionNames(page)).toHaveCount(4)
  const rows = await actionNames(page).evaluateAll((els) => {
    const row = els[0].parentElement!
    const width = row.getBoundingClientRect().width
    const gap = parseFloat(getComputedStyle(row).columnGap)
    const byTop = new Map<number, number[]>()
    for (const el of els as HTMLElement[]) {
      const top = Math.round(el.getBoundingClientRect().top)
      el.style.flexGrow = '0' // its own width, not stretched to fill the line
      byTop.set(top, [...(byTop.get(top) ?? []), el.getBoundingClientRect().width])
      el.style.flexGrow = ''
    }
    return [...byTop.values()].map((widths) => width - widths.reduce((a, b) => a + b, 0) - gap * (widths.length - 1))
  })
  expect(rows).toHaveLength(2)
  for (const spare of rows) expect(spare).toBeGreaterThanOrEqual(12)
})

test('SM-15: closing the share menu shows nothing', async ({ page }) => {
  await stubShare(page, 'closed')
  await playerBox(page).fill('Jayson Tatum')
  await playerBox(page).blur()
  await page.getByRole('button', { name: 'Share', exact: true }).tap()
  await page.waitForFunction(() => (window as unknown as { shared: ShareData[] }).shared.length === 1)
  await page.waitForTimeout(200)
  await expect(page.getByRole('region', { name: 'Your question' }).getByRole('status')).toHaveText('')
})

test('SM-15: without a share menu the two copy buttons stay', async ({ page }) => {
  await page.addInitScript(() => {
    delete (Navigator.prototype as Partial<Navigator>).share
  })
  await page.reload()
  await playerBox(page).fill('Jayson Tatum')
  await playerBox(page).blur()
  await expect(actionNames(page)).toHaveText(['Copy question', 'Copy link', 'Clear all', 'Put on whiteboard'])
  await expect(page.getByRole('button', { name: 'Share', exact: true })).toHaveCount(0)
})

// ---- SM-16: no address line above Ask ----

test('SM-16: the statmuse.com address line is hidden', { tag: '@live' }, async ({ page }) => {
  await expect(page.getByTestId('question-url')).toBeHidden()
  await playerBox(page).fill('LeBron James')
  await playerBox(page).blur()
  await expect(page.getByTestId('question-url')).toBeHidden()
  await expect(askLink(page)).toHaveAttribute('href', 'https://www.statmuse.com/nba/ask/lebron-james-stats')
})

// ---- SM-18: Recent one tap away ----

test('SM-18: the header Recent button jumps to the Recent list', { tag: '@live' }, async ({ page }, testInfo) => {
  // Nothing saved: no button.
  await expect(page.getByTestId('go-recent')).toHaveCount(0)

  await page.evaluate(
    ([recentList, pinnedList]) => {
      localStorage.setItem('smb.recent', JSON.stringify(recentList))
      localStorage.setItem('smb.pinned', JSON.stringify(pinnedList))
    },
    [Array.from({ length: 5 }, (_, i) => entry(i)), [entry(100)]],
  )
  await page.reload()
  await page.evaluate(() => document.fonts.ready)
  const button = page.getByTestId('go-recent')
  await expect(button).toHaveText('Recent')
  await expect(button.locator('svg')).toBeVisible()
  // The header still fits, every button finger-sized, the Recent button left of the gear.
  const header = page.getByTestId('top-bar')
  expect((await header.boundingBox())!.width).toBe(390)
  expect(await header.evaluate((el) => el.scrollWidth)).toBeLessThanOrEqual(390)
  for (const b of await header.getByRole('button').all()) {
    const box = (await b.boundingBox())!
    expect(box.height).toBeGreaterThanOrEqual(44)
    expect(box.width).toBeGreaterThanOrEqual(44)
  }
  for (const tab of ['Player', 'Team leaders']) {
    await expect(place(page, tab)).toBeInViewport({ ratio: 1 })
    expect(await place(page, tab).evaluate((el) => el.scrollWidth <= el.clientWidth), tab).toBe(true)
  }
  const gear = (await page.getByRole('button', { name: 'Default selections' }).boundingBox())!
  expect((await button.boundingBox())!.x).toBeLessThan(gear.x)
  await expectFits(page, testInfo, 'sm18-header')

  const heading = page.getByRole('heading', { name: 'Recent', exact: true })
  await expect(heading).not.toBeInViewport()
  await button.tap()
  await expect(heading).toBeInViewport({ ratio: 1 })
  // Its top at the top of the screen, just under the header.
  const headerBottom = (await header.boundingBox())!.height
  await expect.poll(async () => Math.round((await heading.boundingBox())!.y - headerBottom)).toBeLessThanOrEqual(24)
})

// ---- SM-20: the With box on a phone ----

test('SM-20, SM-37: the With box sits full width under Without, which is under Vs player, and a tap on a suggestion fills it', async ({ page }) => {
  await playerBox(page).fill('Jamal Murray')
  const box = (name: string) => page.getByRole('combobox', { name, exact: true })
  const [vs, withBox, without] = await Promise.all(['Vs player', 'With', 'Without'].map(async (name) => (await box(name).boundingBox())!))
  expect(without!.y).toBeGreaterThan(vs!.y)
  expect(withBox!.y).toBeGreaterThan(without!.y)
  expect(withBox!.width).toBeGreaterThan(280)
  // A phone scrolls a focused box up above its keyboard; Playwright only
  // brings it to the bottom edge, where the list would open off screen.
  await box('With').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await box('With').fill('nikola jok')
  await page.getByRole('listbox', { name: 'Teammates who played' }).getByRole('option', { name: 'Nikola Jokic' }).tap()
  await expect(page.getByRole('list', { name: 'Picked for With', exact: true })).toHaveText('Nikola Jokic✕')
  await expect(question(page)).toHaveText('Jamal Murray stats with Nikola Jokic')
})

// ---- SM-19: phone keyboard hints on the name boxes ----

test('SM-19: every name box asks for capitals, no autocorrect and a Done key', { tag: '@live' }, async ({ page }) => {
  const expectHints = async (box: ReturnType<Page['locator']>, name: string) => {
    await expect(box, name).toHaveAttribute('autocapitalize', 'words')
    await expect(box, name).toHaveAttribute('autocorrect', 'off')
    await expect(box, name).toHaveAttribute('enterkeyhint', 'done')
  }
  for (const id of ['player', 'vs-player', 'with-player', 'without', 'opponent']) await expectHints(page.locator(`input#${id}`), id)
  await place(page, 'Team leaders').tap()
  await expectHints(page.locator('input#team'), 'team')
})

// ---- Career highs on a phone ----

test('Career highs: the four How choices fit at 390px and a tap builds the career-high question', async ({ page }, testInfo) => {
  await playerBox(page).fill('Lakers')
  await chip(page, 'How', 'Career highs').tap()
  await expect(chip(page, 'How', 'Career highs')).toHaveAttribute('aria-pressed', 'true')
  // Side by side, all inside the 390px width, text not cut off.
  for (const name of ['Averages', 'Game by game', 'Career highs', 'Season highs']) {
    const button = chip(page, 'How', name)
    const box = (await button.boundingBox())!
    expect(box.x, name).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width, name).toBeLessThanOrEqual(390)
    expect(await button.evaluate((el) => el.scrollWidth <= el.clientWidth), name).toBe(true)
  }
  await chip(page, 'Period', 'Last season').tap()
  await expect(page.getByTestId('question')).toHaveText('Lakers most points in a game last season')
  await expectFits(page, testInfo, 'best-game')
})

test('Season highs on a phone: a tap builds the best game this season', async ({ page }, testInfo) => {
  await playerBox(page).fill('Celtics')
  await chip(page, 'How', 'Season highs').tap()
  await chip(page, 'Stat', 'Assists').tap()
  await chip(page, 'Court', 'Home').tap()
  await expect(page.getByTestId('question')).toHaveText('Celtics most assists in a game at home this season')
  await expectFits(page, testInfo, 'season-highs')
})

test('SM-10: every suggestion list opens under its box, never over it', async ({ page }) => {
  await expectEveryListUnderItsBox(page, (target) => target.tap())
})

// ---- SM-12: Put on whiteboard ----

test('SM-12: Put on whiteboard on a phone: a tap copies, the line under the buttons says what to do', async ({ page, context }, testInfo) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/?player=Victor+Wembanyama&period=last+5+games')
  const button = page.getByRole('button', { name: 'Put on whiteboard' })
  const note = page.getByTestId('whiteboard-note')
  await expect(button).toHaveAttribute('aria-disabled', 'false')
  await button.scrollIntoViewIfNeeded()
  await button.tap()
  await expect(note).toHaveText('Copied. Paste it on the whiteboard.')
  await expect(note).toBeInViewport()
  expect(JSON.parse(await page.evaluate(() => navigator.clipboard.readText()))).toMatchObject({ espn: '5104157', last: 5 })
  await expectFits(page, testInfo, 'sm12-whiteboard')

  // This season: off, and a tap says why.
  await page.goto('/?player=Victor+Wembanyama&period=this+season')
  await expect(button).toHaveAttribute('aria-disabled', 'true')
  await button.scrollIntoViewIfNeeded()
  await button.tap({ force: true }) // Playwright skips aria-disabled buttons; a real tap still reaches it.
  await expect(note).toHaveText("The whiteboard card can't show this one yet.")
  await expectFits(page, testInfo, 'sm12-whiteboard-off')
})

test('SM-21: on a phone, a small photo right of the question with the number on its corner; the box keeps its height', async ({ page, context }, testInfo) => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64')
  await context.route('https://a.espncdn.com/**', (route) => route.fulfill({ contentType: 'image/png', body: png }))
  const cardHeight = () => page.getByRole('region', { name: 'Your question' }).evaluate((el) => Math.round(el.getBoundingClientRect().height))

  // Without the data: the box as it was.
  await context.route('**/assets/faces-*.js', (route) => route.fulfill({ contentType: 'text/javascript', body: 'throw new Error("test: no faces")' }))
  // Waits until the page asked for the file, so the check below is not just early.
  await Promise.all([page.waitForResponse('**/assets/faces-*.js'), page.goto('/?player=Franz+Wagner&stat=points')])
  await expect(page.getByTestId('bio-line')).toBeVisible()
  await expect(page.getByTestId('question-picture')).toHaveCount(0)
  const before = await cardHeight()

  await context.unroute('**/assets/faces-*.js')
  await page.goto('/?player=Franz+Wagner&stat=points')
  const photo = page.getByTestId('question-photo')
  const number = page.getByTestId('shirt-number')
  await expect(number).toHaveText('#22')
  await expect(photo).toBeVisible()
  expect(await cardHeight()).toBe(before)

  const text = (await page.getByTestId('question').getByText('Franz Wagner').boundingBox())!
  const pic = (await photo.boundingBox())!
  const num = (await number.boundingBox())!
  expect(pic.x).toBeGreaterThanOrEqual(text.x + text.width)
  expect(pic.height).toBeLessThanOrEqual(50)
  // The number sits on the photo's corner, not on a line of its own.
  expect(num.x).toBeGreaterThanOrEqual(pic.x)
  expect(num.x + num.width).toBeLessThanOrEqual(pic.x + pic.width + 1)
  expect(num.y + num.height).toBeLessThanOrEqual(pic.y + pic.height + 1)
  await expectFits(page, testInfo, 'sm21-photo')
})

test('SM-23: two players in Without by tap; the chips wrap inside the box, no sideways scroll', async ({ page }, testInfo) => {
  await playerBox(page).fill('Anthony Davis')
  const without = page.getByRole('combobox', { name: 'Without' })
  for (const [typed, name] of [['luka don', 'Luka Doncic'], ['kyrie', 'Kyrie Irving'], ['klay', 'Klay Thompson']]) {
    // As in the SM-20 test: a phone scrolls the focused box above its keyboard.
    await without.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await without.fill(typed!)
    await page.getByRole('listbox', { name: 'Teammates' }).getByRole('option', { name }).tap()
  }
  const chips = page.getByRole('list', { name: 'Picked for Without' }).getByRole('listitem')
  await expect(chips).toHaveCount(3)
  await expect(question(page)).toHaveText('Anthony Davis stats without Luka Doncic, Kyrie Irving and Klay Thompson')
  // Full: the box says so.
  await expect(page.getByText('3 is the most StatMuse answers well')).toBeVisible()
  // The help bubble stays on screen.
  await page.getByRole('button', { name: 'What Without does' }).tap()
  const tip = (await page.getByRole('tooltip').boundingBox())!
  expect(tip.x).toBeGreaterThanOrEqual(0)
  expect(tip.x + tip.width).toBeLessThanOrEqual(390)
  await page.getByRole('button', { name: 'What Without does' }).tap()
  // Every chip is inside the box, and the box inside the screen.
  const box = (await page.getByTestId('name-box').filter({ has: without }).boundingBox())!
  expect(box.x + box.width).toBeLessThanOrEqual(390)
  for (const c of await chips.all()) {
    const b = (await c.boundingBox())!
    expect(b.x).toBeGreaterThanOrEqual(box.x)
    expect(b.x + b.width).toBeLessThanOrEqual(box.x + box.width + 0.5)
  }
  await expectFits(page, testInfo, 'sm23-three-without')

  await page.getByRole('button', { name: 'Remove Luka Doncic' }).tap()
  await expect(question(page)).toHaveText('Anthony Davis stats without Kyrie Irving and Klay Thompson')
})

// ---- SM-26: age and NBA year on a phone ----

test('SM-26: the longest line wraps in the same order, the page never scrolls sideways', async ({ page }, testInfo) => {
  await playerBox(page).fill('Max Christie')
  await playerBox(page).blur()
  const line = page.getByTestId('bio-line')
  await expect(line).toHaveText(`DAL·23·born 10 Feb 2003·5th year${payPart('Max Christie')}·Draft 2022, round 2, pick 35 (LAL) ↗·Michigan State 2021-22 ↗·Arlington Heights, IL`)
  await expect(line).toHaveAttribute('data-fit', '0')
  // SM-41: his age and birthday stay together; his year may start the next row.
  const [age, born] = await Promise.all([page.getByTestId('bio-age').boundingBox(), page.getByTestId('bio-born').boundingBox()])
  expect(Math.abs(age!.y - born!.y)).toBeLessThanOrEqual(2)
  expect(born!.height).toBeGreaterThanOrEqual(44)
  // Five rows at most.
  expect((await line.boundingBox())!.height).toBeLessThanOrEqual(5 * 44 + 1)
  await line.scrollIntoViewIfNeeded()
  await expectFits(page, testInfo, 'sm26-longest-line')
  expect(await line.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
})

// ---- SM-41: his birthday, and his numbers this season, on a phone ----

test('SM-41: his season wraps under the line in two rows, nothing cut, and the "i" says it in whole words', { tag: '@live' }, async ({ page }, testInfo) => {
  await playerBox(page).fill('Victor Wembanyama')
  await playerBox(page).blur()
  await expect(page.getByTestId('bio-born')).toHaveText('born 4 Jan 2004')
  const season = page.getByTestId('bio-season')
  await expect(season).toContainText(/[\d.]+ MIN·[\d.]+ PTS·[\d.]+ REB·[\d.]+ AST.*FG [\d.]+%.*\d+ games?$/)
  const [first, second] = [(await page.getByTestId('bio-line').boundingBox())!, (await season.boundingBox())!]
  expect(second.y).toBeGreaterThanOrEqual(first.y + first.height - 1)
  expect(second.height).toBeLessThanOrEqual(49)
  // Every number is inside the card's width.
  for (const part of await season.locator('span').all()) {
    const box = (await part.boundingBox())!
    expect(box.x + box.width).toBeLessThanOrEqual(second.x + second.width + 1)
  }
  await season.scrollIntoViewIfNeeded()
  await expectFits(page, testInfo, 'sm41-season')
  await page.getByRole('button', { name: 'More about where Victor Wembanyama comes from' }).tap()
  await expect(page.getByTestId('bio-season-text')).toContainText('of his 3-pointers (3P)')
})

// ---- SM-24: his team in the background line ----

test('SM-24: the team and his pay start the background line, the page never scrolls sideways', async ({ page }, testInfo) => {
  await playerBox(page).fill('Victor Wembanyama')
  await playerBox(page).blur()
  const team = page.getByTestId('bio-team')
  await expect(team).toHaveText('SAS')
  expect((await team.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  // His pay sits next to it, never cut.
  const pay = page.getByTestId('bio-pay')
  await expect(pay).toHaveText(payText('Victor Wembanyama'))
  // SM-43: one piece with the years left, and as easy to tap as the team.
  await expect(pay).toHaveAttribute('href', 'https://www.salaryswish.com/players/victor-wembanyama')
  const payBox = (await pay.boundingBox())!
  expect(payBox.height).toBeGreaterThanOrEqual(44)
  expect(payBox.height).toBeLessThan(80)
  expect(payBox.x + payBox.width).toBeLessThanOrEqual(390)
  await team.scrollIntoViewIfNeeded()
  await expectFits(page, testInfo, 'bio-team')
  await team.tap()
  await expect(page).toHaveURL(/mode=leaders/)
})

test('SM-27: every box starts on one line, the "?" sits the same gap after each word, no row taller', async ({ page }) => {
  await showEveryRow(page)
  const rows = await fieldBoxes(page)
  expectRowsLinedUp(rows, 'phone')
  expectHeightsAtMost(rows, [301, 185, 69, 74, 74, 305])
})

test('SM-30: the With swap on a phone, behind one ⇄ Swap button; with Vs too, one "⇄ Swap" opens both choices, a tap outside closes it', async ({ page }, testInfo) => {
  await page.goto('/?player=Deni+Avdija&view=gamelog&with=Ja+Morant&without=Damian+Lillard&period=last+10+games')
  // One "⇄ Swap" button (a name on it would make a third row of buttons); a tap shows what you get.
  const opener = page.getByTestId('swap-menu')
  await expect(opener).toHaveText('⇄ Swap')
  await opener.scrollIntoViewIfNeeded()
  await opener.tap()
  const swap = page.getByTestId('swap-with')
  await expect(swap).toHaveText('⇄ Ja Morant with Deni Avdija')
  await expectFits(page, testInfo, 'sm30-with')
  expect((await swap.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await swap.tap()
  await expect(page.getByTestId('question')).toHaveText('Ja Morant game log with Deni Avdija without Damian Lillard last 10 games')

  await page.goto('/?player=Shai+Gilgeous-Alexander&with=Jalen+Williams&vs=Giannis+Antetokounmpo')
  const menu = page.getByTestId('swap-menu')
  await menu.scrollIntoViewIfNeeded()
  await menu.tap()
  const choices = page.getByRole('group', { name: 'Swap which players' })
  await expect(choices.getByRole('button')).toHaveCount(2)
  await expectFits(page, testInfo, 'sm30-menu')
  for (const choice of await choices.getByRole('button').all()) expect((await choice.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  await page.getByTestId('question').tap()
  await expect(choices).toHaveCount(0)
  await menu.tap()
  await page.getByTestId('swap-vs').tap()
  await expect(page.getByTestId('question')).toHaveText('Giannis Antetokounmpo stats vs Shai Gilgeous-Alexander with Jalen Williams')
})

// ---- SM-36: With and Without in Team leaders ----

test('SM-36: Without in Team leaders by tap; it fits the screen', async ({ page }, testInfo) => {
  await page.goto('/?mode=leaders&team=Grizzlies&stat=points&period=last+5+games')
  const without = page.getByRole('combobox', { name: 'Without' })
  await without.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await without.fill('ty jer')
  await page.getByRole('listbox', { name: 'Teammates' }).getByRole('option', { name: 'Ty Jerome' }).tap()
  await expect(question(page)).toHaveText('Grizzlies points leaders without Ty Jerome last 5 games')
  await expectFits(page, testInfo, 'sm36-leaders-without')
})

test('SM-37: in Team leaders too, Without is above With', async ({ page }) => {
  await page.goto('/?mode=leaders&team=Grizzlies')
  const top = async (name: string) => (await page.getByRole('combobox', { name, exact: true }).boundingBox())!.y
  expect(await top('With')).toBeGreaterThan(await top('Without'))
})

// ---- SM-35: no cursor in the box on load (a phone would throw its keyboard up) ----

test('SM-35: on a phone nothing has the cursor when the site opens', async ({ page }) => {
  for (const address of ['/', '/?mode=leaders', '/?player=Jayson+Tatum']) {
    await page.goto(address)
    await expect(question(page)).toBeVisible()
    await page.waitForTimeout(200)
    expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('BODY')
  }
  // Held sideways it is wider than the phone layout, and still a phone.
  await page.setViewportSize({ width: 844, height: 390 })
  await page.goto('/')
  await expect(question(page)).toBeVisible()
  await page.waitForTimeout(200)
  expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('BODY')
})

// ---- SM-45: a team's own line ----

test('SM-45: a team has its line on the phone too: it wraps, and "i" opens the rest', { tag: '@live' }, async ({ page }, testInfo) => {
  await page.goto('/?mode=leaders&team=Timberwolves')
  const line = page.getByTestId('team-line-text')
  await expect(line).toHaveText(/^MIN·\d+-\d+ · \d+(st|nd|rd|th) West·Coach [A-Z]/)
  // SM-46: its links, each a finger tall.
  const links = page.getByTestId('team-links').getByRole('link')
  await expect(links).toHaveText([/^Payroll & cap/, /^Draft picks/, /^Depth chart/, /^Trades/])
  for (const link of await links.all()) expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(43.5)
  await expectFits(page, testInfo, 'sm46-team-links')
  const details = page.getByTestId('team-details')
  await expect(details).toHaveCount(0)
  await page.getByRole('button', { name: 'More about the Timberwolves' }).tap()
  await expect(details).toContainText('Marc Lore and Alex Rodriguez')
  await expect(details).toContainText('Target Center')
  await expectFits(page, testInfo, 'sm45-team-line')
  await page.getByTestId('question').tap()
  await expect(details).toHaveCount(0)
})
