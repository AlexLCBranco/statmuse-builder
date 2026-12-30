import { expect, test, type Page } from './test.js'

/**
 * SM-5: the "Other sites" buttons under the question. Which page each one
 * opens is unit-tested (src/domain/sites.test.ts) and every kind of link is
 * opened on the real sites by scripts/check-sites.mjs; here: the buttons on
 * the page, for each kind of selection, and (live runs only) one real page
 * of each kind.
 */

test.beforeEach(async ({ context, page }) => {
  await context.route('https://www.statmuse.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '<title>stub</title>' }))
  await page.goto('/')
})

const playerBox = (page: Page) => page.getByRole('combobox', { name: 'Player', exact: true })
const sites = (page: Page) => page.getByRole('group', { name: 'Other sites', exact: true })
const site = (page: Page, name: 'rotations' | 'espn' | 'bbref' | 'crafted' | 'nba' | 'salaryswish' | 'radarnba' | 'propsmadness') => page.getByTestId(`site-${name}`)

test.describe('at 1280x800', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('a player: Hoop Rotations, ESPN splits, Basketball-Reference and CraftedNBA; Game by game opens the game log', { tag: '@live' }, async ({ page }) => {
    // Nothing to link yet.
    await expect(sites(page)).toHaveCount(0)

    await playerBox(page).fill('Victor Wembanyama')
    await expect(sites(page).getByRole('link')).toHaveText(['Hoop RotationsWhen he plays↗', 'Hoops JunkieOn/off, news↗', 'PropsMadnessProps research↗', 'Radar NBALive stat tracker↗', 'Basketball-ReferenceWhole career↗', 'ESPNHome, away, wins↗', 'CraftedNBAShot chart↗', 'NBA.comPotential assists↗', 'Basketball-ReferenceTrades↗', 'Salary SwishPay↗'])
    await expect(site(page, 'espn')).toHaveAttribute('href', 'https://www.espn.com/nba/player/splits/_/id/5104157')
    await expect(site(page, 'bbref')).toHaveAttribute('href', 'https://www.basketball-reference.com/search/search.fcgi?search=Victor+Wembanyama')
    await expect(site(page, 'crafted')).toHaveAttribute('href', 'https://craftednba.com/players/victor-wembanyama')
    for (const name of ['espn', 'bbref', 'crafted', 'nba'] as const) {
      await expect(site(page, name)).toHaveAttribute('target', '_blank')
      await expect(site(page, name)).toHaveAttribute('rel', 'noopener noreferrer')
      // The hover says what opens and why, starting with the site's name.
      expect(await site(page, name).getAttribute('title')).toMatch(/^(ESPN|Basketball-Reference|CraftedNBA|NBA.com): .{30,}/)
    }

    await page.getByRole('group', { name: 'How', exact: true }).getByRole('button', { name: 'Game by game' }).click()
    await expect(site(page, 'espn')).toHaveText('ESPNEvery game↗')
    await expect(site(page, 'espn')).toHaveAttribute('href', 'https://www.espn.com/nba/player/gamelog/_/id/5104157')

    // Under the action buttons, inside the card, and the page still does not scroll.
    const row = (await sites(page).boundingBox())!
    const clear = (await page.getByRole('button', { name: 'Clear all' }).boundingBox())!
    const card = (await page.getByRole('region', { name: 'Your question' }).boundingBox())!
    expect(row.y).toBeGreaterThanOrEqual(clear.y + clear.height)
    expect(row.y + row.height).toBeLessThanOrEqual(card.y + card.height)
    expect(await page.evaluate(() => [document.documentElement.scrollHeight - innerHeight, scrollY])).toEqual([0, 0])
  })

  test('a name that is not on a roster: both searches, no CraftedNBA', async ({ page }) => {
    await playerBox(page).fill('Michael Jordan')
    await expect(sites(page).getByRole('link')).toHaveText(['Hoop RotationsWhen he plays↗', 'Hoops JunkieToday\'s games↗', 'PropsMadnessProps research↗', 'Basketball-ReferenceWhole career↗', 'ESPNSearch↗'])
    await expect(site(page, 'espn')).toHaveAttribute('href', 'https://www.espn.com/search/_/q/Michael%20Jordan')
    await expect(site(page, 'bbref')).toHaveAttribute('href', 'https://www.basketball-reference.com/search/search.fcgi?search=Michael+Jordan')
  })

  test('a roster player CraftedNBA has no page for: the button is shown but goes nowhere', async ({ page }) => {
    // Made up: who has none changes with the daily update (SM-47).
    await page.route(/\/assets\/bios-.*\.js$/, async (route) => {
      const response = await route.fetch()
      const text = await response.text()
      const body = text.replace(/,"?crafted"?:["'`]nate-bittle["'`]/, '')
      expect(body.length).toBeLessThan(text.length)
      await route.fulfill({ response, body })
    })
    await playerBox(page).fill('Nate Bittle')
    await expect(site(page, 'espn')).toHaveAttribute('href', /\/nba\/player\/splits\/_\/id\/\d+$/)
    await expect(site(page, 'crafted')).toHaveAttribute('aria-disabled', 'true')
    await expect(site(page, 'crafted')).not.toHaveAttribute('href')
    await expect(site(page, 'crafted')).toHaveAttribute('title', 'CraftedNBA has no page for Nate Bittle yet.')
  })

  test('a team and the league: the team pages, and the league table sorted by the chosen stat', async ({ page }) => {
    // A team in the Player box.
    await playerBox(page).fill('warriors')
    await expect(sites(page).getByRole('link')).toHaveText(['Hoop RotationsWhen they play↗', 'Hoops JunkieLineups, pay↗', 'PropsMadnessProps research↗', 'ESPNWhole team↗', 'Basketball-ReferenceTeam season↗', 'NBA.comPotential assists↗'])
    await expect(site(page, 'espn')).toHaveAttribute('href', 'https://www.espn.com/nba/team/stats/_/name/gs')
    await expect(site(page, 'bbref')).toHaveAttribute('href', 'https://www.basketball-reference.com/teams/GSW/2027.html')

    // Team leaders: nothing until a team is picked, then that team.
    await page.getByTestId('where-leaders').click()
    await expect(sites(page)).toHaveCount(0)
    const teamBox = page.getByRole('combobox', { name: 'Team', exact: true })
    await teamBox.fill('nets')
    await teamBox.press('Enter')
    await expect(site(page, 'espn')).toHaveAttribute('href', 'https://www.espn.com/nba/team/stats/_/name/bkn')
    await expect(site(page, 'bbref')).toHaveAttribute('href', 'https://www.basketball-reference.com/teams/BRK/2027.html')

    // The league: sorted by the stat chip.
    await page.goto('/?mode=leaders&team=NBA&stat=blocks')
    await expect(sites(page).getByRole('link')).toHaveText(['Hoops JunkieToday\'s games↗', 'PropsMadnessProps research↗', 'ESPNWhole league↗', 'Basketball-ReferenceLeague leaders↗', 'NBA.comPotential assists↗'])
    await expect(site(page, 'espn')).toHaveAttribute('href', 'https://www.espn.com/nba/stats/player/_/table/defensive/sort/avgBlocks/dir/desc')
    await page.getByRole('group', { name: 'Stat', exact: true }).getByRole('button', { name: 'Assists', exact: true }).click()
    await expect(site(page, 'espn')).toHaveAttribute('href', 'https://www.espn.com/nba/stats/player/_/table/offensive/sort/avgAssists/dir/desc')
    await expect(site(page, 'bbref')).toHaveAttribute('href', 'https://www.basketball-reference.com/leagues/NBA_2027_leaders.html')
  })

  test('NBA.com potential assists: the team passing table, with the filters NBA.com understands', { tag: '@live' }, async ({ page }) => {
    await playerBox(page).fill('Domantas Sabonis')
    const nba = site(page, 'nba')
    await expect(nba).toHaveText('NBA.comPotential assists↗')
    await expect(nba).toHaveAttribute('href', 'https://www.nba.com/stats/players/passing?TeamID=1610612758')
    await expect(nba).toHaveAttribute('title', /^NBA.com: how the Kings players pass, with potential assists. A potential assist is a pass to a teammate who shoots right away, made or missed. Find Domantas Sabonis on the list.$/)

    // Game by game asks for totals; home and wins go along.
    await page.goto('/?player=Domantas+Sabonis&view=gamelog&court=at+home&result=in+wins')
    await expect(nba).toHaveAttribute('href', 'https://www.nba.com/stats/players/passing?TeamID=1610612758&PerMode=Totals&Location=Home&Outcome=W')

    // A team and the league.
    await page.goto('/?mode=leaders&team=Celtics')
    await expect(nba).toHaveAttribute('href', 'https://www.nba.com/stats/players/passing?TeamID=1610612738')
    await page.goto('/?mode=leaders&team=NBA')
    await expect(nba).toHaveAttribute('href', 'https://www.nba.com/stats/players/passing')
  })

  test('a link with a player: the buttons are there from the first paint and nothing jumps', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as { __cls?: number }
      w.__cls = 0
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
          if (!entry.hadRecentInput) w.__cls! += entry.value
        }
      }).observe({ type: 'layout-shift', buffered: true })
    })
    for (const url of ['/?player=Victor+Wembanyama', '/?player=Nate+Bittle', '/?mode=leaders&team=Celtics']) {
      await page.goto(url)
      await expect(site(page, 'espn')).toHaveAttribute('href', /espn\.com\/nba\/(player\/splits|team\/stats)/)
      await page.waitForTimeout(300)
      expect(await page.evaluate(() => (window as { __cls?: number }).__cls ?? 0), url).toBeLessThan(0.02)
    }
  })
})

test.describe('SM-28 at 1366x768', () => {
  test.use({ viewport: { width: 1366, height: 768 } })

  test('Hoops Junkie: his page for a player, the team page in Team leaders, and three lines at most', { tag: '@live' }, async ({ page }) => {
    const hj = page.getByTestId('site-hoopsjunkie')
    await playerBox(page).fill('Victor Wembanyama')
    await expect(hj).toHaveText('Hoops JunkieOn/off, news↗')
    await expect(hj).toHaveAttribute('href', /^https:\/\/hoopsjunkie\.io\/player\/[a-z0-9-]+$/)
    await expect(hj).toHaveAttribute('href', 'https://hoopsjunkie.io/player/victor-wembanyama')
    await expect(hj).toHaveAttribute('target', '_blank')
    await expect(hj).toHaveAttribute('rel', 'noopener noreferrer')
    expect(await hj.getAttribute('title')).toMatch(/^Hoops Junkie: Victor Wembanyama's page\./)
    // Hoop Rotations stays first; Hoops Junkie comes right after it.
    const ids = await sites(page).getByRole('link').evaluateAll((els) => els.map((el) => el.getAttribute('data-testid')))
    expect(ids.slice(0, 2)).toEqual(['site-rotations', 'site-hoopsjunkie'])

    // The row never fit one line at 1366 (six buttons need ~1240 px of the
    // card's 872): it stays two lines at 1366, as before SM-28. SM-29's
    // Salary Swish fits there only with its short "Pay" ("Career pay" made a
    // third line). SM-38 and SM-39 add two more: three lines at both widths
    // (at 1280 only with Basketball-Reference before ESPN), which
    // the owner is fine with (2026-12-24). SM-44's Trades makes a fourth at
    // 1280 only; what must fit is his own screen
    // (the 1900x870 test below).
    await expect(site(page, 'crafted')).toHaveAttribute('href', /craftednba/)
    for (const [width, lines] of [[1366, 3], [1280, 4]] as const) {
      await page.setViewportSize({ width, height: 768 })
      const rows = await sites(page).getByRole('link').evaluateAll((els) => new Set(els.map((el) => Math.round(el.getBoundingClientRect().top))).size)
      expect(rows, `${width} px`).toBe(lines)
    }

    // Team leaders with one team: that team's page.
    await page.goto('/?mode=leaders&team=Spurs')
    await expect(hj).toHaveText('Hoops JunkieLineups, pay↗')
    await expect(hj).toHaveAttribute('href', 'https://hoopsjunkie.io/team/sas')
  })
})

test.describe('SM-29 at 1280x800', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('Salary Swish: last button, his career pay page, only for a player', { tag: '@live' }, async ({ page }) => {
    const pay = site(page, 'salaryswish')
    await playerBox(page).fill('Jaren Jackson Jr.')
    await expect(pay).toHaveText('Salary SwishPay↗')
    await expect(pay).toHaveAttribute('href', 'https://www.salaryswish.com/players/jaren-jacksonjr')
    await expect(pay).toHaveAttribute('target', '_blank')
    expect(await pay.getAttribute('title')).toMatch(/^Salary Swish: what Jaren Jackson Jr\. is paid\./)
    const ids = await sites(page).getByRole('link').evaluateAll((els) => els.map((el) => el.getAttribute('data-testid')))
    expect(ids.at(-1)).toBe('site-salaryswish')

    // A team or the league: no pay button.
    await page.goto('/?mode=leaders&team=Spurs')
    await expect(sites(page)).toBeVisible()
    await expect(pay).toHaveCount(0)
  })
})

test.describe('SM-44 at 1280x800', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('Trades opens every trade and signing of his, only for a player', { tag: '@live' }, async ({ page, context }) => {
    await context.route('https://www.basketball-reference.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '<title>stub</title>' }))
    const trades = page.getByTestId('site-trades')
    await playerBox(page).fill('James Harden')
    await expect(trades).toHaveText('Basketball-ReferenceTrades↗')
    await expect(trades).toHaveAttribute('href', 'https://www.basketball-reference.com/players/h/hardeja01.html#all_transactions')
    await expect(trades).toHaveAttribute('title', /every trade, signing and waiver of James Harden/)
    const popup = page.waitForEvent('popup')
    await trades.click()
    expect((await popup).url()).toBe('https://www.basketball-reference.com/players/h/hardeja01.html#all_transactions')

    // A team, in either place: no button.
    await playerBox(page).fill('warriors')
    await expect(site(page, 'espn')).toHaveText('ESPNWhole team↗')
    await expect(trades).toHaveCount(0)
    await page.goto('/?mode=leaders&team=Spurs')
    await expect(sites(page)).toBeVisible()
    await expect(trades).toHaveCount(0)
  })
})

test.describe("the owner's screen, 1900x870", () => {
  test.use({ viewport: { width: 1900, height: 870 } })

  test('SM-38: Radar NBA opens its front page in a new tab, only for a player', { tag: '@live' }, async ({ page, context }) => {
    await context.route('https://radarnba.vercel.app/**', (route) => route.fulfill({ contentType: 'text/html', body: '<title>stub</title>' }))
    const radar = site(page, 'radarnba')
    await playerBox(page).fill('Victor Wembanyama')
    await expect(radar).toHaveText('Radar NBALive stat tracker↗')
    await expect(radar).toHaveAttribute('title', 'Opens Radar NBA. Pick the player there.')
    const popup = page.waitForEvent('popup')
    await radar.click()
    expect((await popup).url()).toBe('https://radarnba.vercel.app/')

    // A team: no button.
    await page.goto('/?mode=leaders&team=Spurs')
    await expect(sites(page)).toBeVisible()
    await expect(radar).toHaveCount(0)
  })

  test('SM-39: PropsMadness opens his page in a new tab, and the board for a team', { tag: '@live' }, async ({ page, context }) => {
    await context.route('https://propsmadness.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '<title>stub</title>' }))
    const props = site(page, 'propsmadness')
    await playerBox(page).fill('Shai Gilgeous-Alexander')
    await expect(props).toHaveAttribute('href', 'https://propsmadness.com/nba/players/shai-gilgeous-alexander')
    const popup = page.waitForEvent('popup')
    await props.click()
    expect((await popup).url()).toBe('https://propsmadness.com/nba/players/shai-gilgeous-alexander')
    // Right after Hoops Junkie, then Radar NBA.
    const ids = await sites(page).getByRole('link').evaluateAll((els) => els.map((el) => el.getAttribute('data-testid')))
    expect(ids.slice(1, 4)).toEqual(['site-hoopsjunkie', 'site-propsmadness', 'site-radarnba'])

    // A kind of name not seen on the site, and a team: the board, and the hover says so.
    await playerBox(page).fill('Jaren Jackson Jr.')
    await expect(props).toHaveAttribute('href', 'https://propsmadness.com/nba/props')
    await page.goto('/?mode=leaders&team=Spurs')
    await expect(props).toHaveAttribute('href', 'https://propsmadness.com/nba/props')
    await expect(props).toHaveAttribute('title', "PropsMadness has no team pages: this opens tonight's board.")
  })

  test('with a player picked the whole page fits: nothing scrolls, small words kept', async ({ page }) => {
    // Short and long names, and the longest background line (Max Christie, see PROJECT.md).
    for (const name of ['Victor Wembanyama', 'Shai Gilgeous-Alexander', 'Max Christie', 'LeBron James']) {
      await page.goto(`/?player=${encodeURIComponent(name)}`)
      await expect(site(page, 'crafted')).toHaveAttribute('href', /craftednba/)
      await expect(page.getByTestId('bio-line')).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      await expect(site(page, 'propsmadness').getByText('Props research')).toBeVisible()
      await expect(site(page, 'radarnba').getByText('Live stat tracker')).toBeVisible()
      const hidden = await page.evaluate(() => {
        const main = document.querySelector('main')!
        return { page: document.documentElement.scrollHeight - innerHeight, builder: main.scrollHeight - main.clientHeight }
      })
      expect(hidden, name).toEqual({ page: 0, builder: 0 })
      await expect(page.getByTestId('filter-row').last(), name).toBeInViewport({ ratio: 1 })
    }
  })
})

test('each kind of link opens the right page on the real site (live site only)', { tag: '@live' }, async ({ page, context }) => {
  test.skip(!process.env.BASE_URL, 'opens ESPN, Basketball-Reference and CraftedNBA; runs with e2e:prod')
  test.setTimeout(180_000)

  /** Follows the button like a click (new tab) and returns that page's title and address. */
  async function follow(name: 'espn' | 'bbref' | 'crafted') {
    const href = (await site(page, name).getAttribute('href'))!
    const tab = await context.newPage()
    try {
      // ESPN sometimes answers with a "Loading…" page first; the real one comes on the next try.
      for (let tries = 1; ; tries++) {
        const response = await tab.goto(href, { waitUntil: 'domcontentloaded', timeout: 45_000 })
        if (response?.status() !== 202 || tries >= 4) return { status: response?.status(), title: await tab.title(), url: tab.url() }
        await tab.waitForTimeout(1500)
      }
    } finally {
      await tab.close()
    }
  }

  // A player, Averages.
  await playerBox(page).fill('Victor Wembanyama')
  await expect(site(page, 'crafted')).toHaveAttribute('href', /craftednba/)
  let espn = await follow('espn')
  expect(espn.status).toBe(200)
  expect(espn.title).toMatch(/Wembanyama.*Splits/)
  const crafted = await follow('crafted')
  expect(crafted.status).toBe(200)
  expect(crafted.title).toMatch(/Wembanyama.*Shot Chart/)
  const career = await follow('bbref')
  expect(career.status).toBe(200)
  expect(career.url).toMatch(/\/players\/w\/wemba/)
  expect(career.title).toContain('Wembanyama')

  // Game by game.
  await page.getByRole('group', { name: 'How', exact: true }).getByRole('button', { name: 'Game by game' }).click()
  espn = await follow('espn')
  expect(espn.status).toBe(200)
  expect(espn.url).toContain('/gamelog/')
  expect(espn.title).toMatch(/Wembanyama.*Stats per Game/)

  // A team. (Basketball-Reference allows few pages a minute: wait between its pages.)
  await page.goto('/?mode=leaders&team=Celtics')
  espn = await follow('espn')
  expect(espn.status).toBe(200)
  expect(espn.title).toMatch(/Celtics.*Stats/)
  await page.waitForTimeout(4000)
  const team = await follow('bbref')
  expect(team.status).toBe(200)
  expect(team.title).toMatch(/2026-27 Boston Celtics/)

  // The league.
  await page.goto('/?mode=leaders&team=NBA&stat=assists')
  espn = await follow('espn')
  expect(espn.status).toBe(200)
  expect(espn.title).toMatch(/Stat Leaders/)
  await page.waitForTimeout(4000)
  const league = await follow('bbref')
  expect(league.status).toBe(200)
  expect(league.title).toMatch(/2026-27 NBA Leaders/)
})
