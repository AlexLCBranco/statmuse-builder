import { expect, test, type Page } from './test.js'

/** SM-45: a team's own line, where a player's stands. Its numbers change with every sync, so the tests only check how they read. */

const line = (page: Page) => page.getByTestId('team-line-text')
const details = (page: Page) => page.getByTestId('team-details')
const RECORD = /\d+-\d+ · \d+(st|nd|rd|th) West/

test('a team in Team leaders: record, place and coach; the hover has the rest', { tag: '@live' }, async ({ page }) => {
  await page.goto('/?mode=leaders&team=Warriors')
  await expect(line(page)).toHaveText(/^GSW·\d+-\d+ · \d+(st|nd|rd|th) West·Coach [A-Z]/)
  await expect(page.getByTestId('team-record')).toHaveAttribute('title', /At home: won \d+, lost \d+\. Away: .* Last 10 games: /)
  await expect(page.getByTestId('team-coach')).toHaveAttribute('title', /Owner: Joe Lacob.*Manager: Mike Dunleavy Jr\./)
  await expect(page.getByTestId('team-team')).toHaveAttribute('title', /Chase Center, in San Francisco/)
  await expect(details(page)).toHaveCount(0)
  await line(page).hover()
  await expect(details(page)).toContainText(/Joe Lacob and Peter Guber \(checked \d+ [A-Z][a-z]{2} \d{4}\)/)
  await expect(details(page)).toContainText('Chase Center')
})

test('a team typed in the Player box gets it too; the league and a player do not', async ({ page }) => {
  await page.goto('/?player=Warriors')
  await expect(line(page)).toContainText(RECORD)
  await page.goto('/?mode=leaders&team=NBA')
  await expect(page.getByTestId('sites')).toBeVisible()
  await expect(page.getByTestId('team-line')).toHaveCount(0)
  await page.goto('/?player=Stephen+Curry')
  await expect(page.getByTestId('bio-line')).toBeVisible()
  await expect(page.getByTestId('team-line')).toHaveCount(0)
})

test('SM-46: links to its payroll, draft picks, depth chart and trades', { tag: '@live' }, async ({ page }) => {
  await page.goto('/?mode=leaders&team=Warriors')
  const links = page.getByTestId('team-links').getByRole('link')
  await expect(links).toHaveText([/^Payroll & cap/, /^Draft picks/, /^Depth chart/, /^Trades/])
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(link).toHaveAttribute('href', /(teams\/warriors|Future\/Warriors\.htm|name\/gs|trades\/warriors)$/)
  }
  await expect(page.getByTestId('team-link-payroll')).toHaveAttribute('title', /The apron is a line for spending/)
  // Picking another team by hand changes them.
  await page.goto('/?player=76ers')
  await expect(page.getByTestId('team-link-payroll')).toHaveAttribute('href', 'https://www.salaryswish.com/teams/sixers')
})

for (const width of [1280, 1900])
  test(`at ${width}px the line landing moves nothing, and nothing is cut`, async ({ page }) => {
    await page.setViewportSize({ width, height: 870 })
    let release = () => {}
    const held = new Promise<void>((resolve) => (release = resolve))
    await page.route(/\/assets\/teamInfo-.*\.js/, async (route) => {
      await held
      await route.continue()
    })
    await page.goto('/?mode=leaders&team=Timberwolves')
    const sites = page.getByTestId('sites')
    await expect(page.getByTestId('team-line')).toBeAttached()
    const before = await sites.boundingBox()
    const links = page.getByTestId('team-links')
    const linksBefore = await links.boundingBox()
    await expect(line(page)).toHaveCount(0)
    release()
    await expect(line(page)).toBeVisible()
    expect(await sites.boundingBox()).toEqual(before)
    expect(await links.boundingBox()).toEqual(linksBefore)
    await line(page).hover()
    expect(await line(page).evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
  })
