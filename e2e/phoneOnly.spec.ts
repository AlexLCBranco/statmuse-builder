import { expect, test, type Page } from './test.js'

/**
 * Batch C (SM-13 to SM-16) changes only the phone layout. These run in the
 * desktop project (1280px wide) and check the desktop page did not change.
 * The phone side is in phone.spec.ts.
 */

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/?player=LeBron+James')
  await page.evaluate(() => document.fonts.ready)
})

const card = (page: Page) => page.getByRole('region', { name: 'Your question' })

test('SM-13: desktop has no Ask bar and keeps the question card above the filters', async ({ page }) => {
  await expect(page.getByTestId('question')).toHaveText('LeBron James stats')
  await expect(page.getByTestId('ask-bar')).toHaveCount(0)
  const cardTop = (await card(page).boundingBox())!.y
  const playerTop = (await page.getByRole('combobox', { name: 'Player', exact: true }).boundingBox())!.y
  expect(cardTop).toBeLessThan(playerTop)
})

test('SM-14: desktop keeps the bio on one cut line and the site buttons with their words', async ({ page }) => {
  const line = page.getByTestId('bio-line')
  await expect(line).toContainText('·')
  expect(await line.evaluate((el) => getComputedStyle(el).flexWrap)).toBe('nowrap')
  const espn = page.getByTestId('site-espn')
  await expect(espn.locator('span').nth(1)).toBeVisible()
  // The site buttons are a row of chips, not a two-column grid.
  expect(await page.getByTestId('sites').evaluate((el) => getComputedStyle(el).display)).toBe('flex')
})

test('SM-15: desktop keeps the copy buttons, even when the browser can share', async ({ page }) => {
  await page.addInitScript(() => {
    Navigator.prototype.share = () => Promise.resolve()
  })
  await page.reload()
  await expect(card(page).getByRole('button', { name: 'Copy question' })).toBeVisible()
  await expect(card(page).getByRole('button', { name: 'Copy link' })).toBeVisible()
  await expect(card(page).getByRole('button', { name: 'Share', exact: true })).toHaveCount(0)
})

test('SM-16: desktop still shows the address line', async ({ page }) => {
  await expect(page.getByTestId('question-url')).toBeVisible()
  await expect(page.getByTestId('question-url')).toHaveText('https://www.statmuse.com/nba/ask/lebron-james-stats')
})

test('SM-18: desktop has no Recent button in the header, even with saved questions', async ({ page }) => {
  await page.evaluate(() =>
    localStorage.setItem('smb.recent', JSON.stringify([{ question: 'LeBron James stats', query: { mode: 'player', view: 'averages', player: 'LeBron James' } }])),
  )
  await page.reload()
  await expect(page.getByTestId('recent').getByRole('link')).toHaveCount(1)
  await expect(page.getByTestId('go-recent')).toHaveCount(0)
})
