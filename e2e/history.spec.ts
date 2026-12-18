import { expect, test, type Page } from './test.js'

/**
 * SM-34: the "View more" button under Recent and the History page it opens:
 * every kept search (the last 300, and the pinned ones), grouped by day,
 * with a filter. Each test seeds its own searches in a fresh browser
 * context (localStorage is thrown away afterwards).
 */

/** Friday 18 Dec 2026, 15:00: "Today" in these tests. */
const NOW = new Date(2026, 11, 18, 15, 0)
const at = (day: number, hour = 12) => new Date(2026, 11, day, hour).getTime()

test.beforeEach(async ({ context, page }) => {
  await page.clock.setFixedTime(NOW)
  await context.route('https://www.statmuse.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '<title>stub</title>' }))
  await page.goto('/')
})

interface Seed {
  question: string
  query: Record<string, string>
  at?: number
}

const seed = (player: string, stat: string, when?: number): Seed => ({
  question: `${player} ${stat} last 10 games`,
  query: { mode: 'player', view: 'averages', player, stat, period: 'last 10 games' },
  ...(when === undefined ? {} : { at: when }),
})

async function seedSaved(page: Page, recent: Seed[], pinned: Seed[] = []) {
  await page.evaluate(
    ([r, p]) => {
      localStorage.setItem('smb.recent', JSON.stringify(r))
      localStorage.setItem('smb.pinned', JSON.stringify(p))
    },
    [recent, pinned],
  )
  await page.goto('/')
}

const recent = (page: Page) => page.getByTestId('recent')
const pinned = (page: Page) => page.getByTestId('pinned')
const history = (page: Page) => page.getByTestId('history')
const viewMore = (page: Page) => page.getByRole('button', { name: 'View more', exact: true })
const filterBox = (page: Page) => page.getByRole('searchbox', { name: 'Filter your searches' })
const dayHeadings = (page: Page) => history(page).getByRole('heading', { level: 3 })
const day = (page: Page, label: string) => history(page).getByRole('region', { name: label, exact: true })
const question = (page: Page) => page.getByTestId('question')

const MANY = Array.from({ length: 20 }, (_, i) => seed(`Player ${i}`, 'points', at(18, 14) - i * 60_000))

test('View more opens the History page with every search; Back returns; the Recent list still shows 12', { tag: '@live' }, async ({ page }) => {
  await seedSaved(page, MANY)
  await expect(recent(page).getByRole('link')).toHaveCount(12)
  await viewMore(page).click()

  await expect(page).toHaveURL(/#history$/)
  await expect(page).toHaveTitle('History — StatMuse Builder')
  await expect(history(page).getByRole('heading', { name: 'History', level: 2 })).toBeVisible()
  await expect(page.getByTestId('history-count')).toHaveText('20 searches · the last 300 are kept')
  await expect(history(page).getByRole('link')).toHaveCount(20)
  await expect(history(page).getByRole('link').first()).toHaveText('Player 0 points last 10 games')
  await expect(recent(page)).toHaveCount(0)
  // No place is marked in the header.
  await expect(page.getByTestId('where-tabs').locator('[aria-current="page"]')).toHaveCount(0)

  // The browser's Back.
  await page.goBack()
  await expect(history(page)).toHaveCount(0)
  await expect(recent(page).getByRole('link')).toHaveCount(12)
  await expect(page).not.toHaveURL(/#history/)

  // Forward, then the page's own Back button.
  await page.goForward()
  await expect(history(page)).toBeVisible()
  await page.getByRole('button', { name: '← Back' }).click()
  await expect(history(page)).toHaveCount(0)
  await expect(recent(page)).toBeVisible()
})

test('a reload stays on the History page; its Back still goes to the builder', async ({ page }) => {
  await seedSaved(page, MANY)
  await viewMore(page).click()
  await page.reload()
  await expect(history(page)).toBeVisible()
  await page.getByRole('button', { name: '← Back' }).click()
  await expect(recent(page)).toBeVisible()
  await expect(page).not.toHaveURL(/#history/)
})

test('searches are grouped by day, newest first; older saves with no date come last', async ({ page }) => {
  await seedSaved(
    page,
    [seed('LeBron James', 'points', at(18, 10)), seed('Stephen Curry', 'assists', at(17, 20)), seed('Jayson Tatum', 'rebounds', at(14)), seed('Old Player', 'points')],
    [seed('Nikola Jokic', 'assists', at(18, 13))],
  )
  await viewMore(page).click()
  await expect(dayHeadings(page)).toHaveText(['Today', 'Yesterday', 'Mon 14 Dec', 'Earlier'])
  await expect(day(page, 'Today').getByRole('link')).toHaveText(['Nikola Jokic assists last 10 games', 'LeBron James points last 10 games'])
  await expect(day(page, 'Yesterday').getByRole('link')).toHaveText(['Stephen Curry assists last 10 games'])
  await expect(day(page, 'Mon 14 Dec').getByRole('link')).toHaveText(['Jayson Tatum rebounds last 10 games'])
  await expect(day(page, 'Earlier').getByRole('link')).toHaveText(['Old Player points last 10 games'])
  // A pinned search shows its filled star, as in Pinned.
  await expect(day(page, 'Today').getByRole('button', { name: 'Unpin “Nikola Jokic assists last 10 games”' })).toBeVisible()
})

test('a new search is dated today', async ({ page }) => {
  await page.getByRole('combobox', { name: 'Player', exact: true }).fill('Jalen Brunson')
  const popup = page.waitForEvent('popup')
  await page.getByRole('region', { name: 'Your question' }).getByRole('link', { name: /Ask StatMuse/ }).click()
  await (await popup).close()
  await viewMore(page).click()
  await expect(dayHeadings(page)).toHaveText(['Today'])
  await expect(page.getByTestId('history-count')).toHaveText('1 search · the last 300 are kept')
})

test('the filter narrows by a word anywhere in the question; no match says so', async ({ page }) => {
  await seedSaved(page, [seed('LeBron James', 'points', at(18)), seed('Stephen Curry', 'assists', at(17)), seed('Jayson Tatum', 'assists', at(14))])
  await viewMore(page).click()
  await expect(filterBox(page)).toHaveAttribute('placeholder', 'Type a player, a team or a word')

  await filterBox(page).fill('ASSISTS')
  await expect(history(page).getByRole('link')).toHaveText(['Stephen Curry assists last 10 games', 'Jayson Tatum assists last 10 games'])
  await expect(dayHeadings(page)).toHaveText(['Yesterday', 'Mon 14 Dec'])

  await filterBox(page).fill('tatum assists')
  await expect(history(page).getByRole('link')).toHaveText(['Jayson Tatum assists last 10 games'])

  await filterBox(page).fill('jokic')
  await expect(history(page).getByRole('link')).toHaveCount(0)
  await expect(history(page)).toContainText("Nothing matches 'jokic'.")

  await filterBox(page).fill('')
  await expect(history(page).getByRole('link')).toHaveCount(3)
})

test('with nothing saved: no View more, and the page says "No searches yet."', async ({ page }) => {
  await expect(viewMore(page)).toHaveCount(0)
  await page.goto('/#history')
  await expect(history(page)).toContainText('No searches yet.')
  await expect(page.getByTestId('history-count')).toHaveText('0 searches · the last 300 are kept')
  await expect(filterBox(page)).toHaveCount(0)
})

test('star, ✕ and Edit do the same as in Recent', async ({ page }) => {
  await seedSaved(page, [seed('LeBron James', 'points', at(18, 10)), seed('Stephen Curry', 'assists', at(17)), seed('Jayson Tatum', 'rebounds', at(14))])
  await viewMore(page).click()

  // ☆ pins it: it stays on the page with a filled star, and is in Pinned.
  const lebron = 'LeBron James points last 10 games'
  await history(page).getByRole('button', { name: `Pin “${lebron}”` }).click()
  await expect(history(page).getByRole('button', { name: `Unpin “${lebron}”` })).toBeVisible()
  await expect(history(page).getByRole('button', { name: `Remove “${lebron}”` })).toHaveCount(0)
  // ★ unpins it again.
  await history(page).getByRole('button', { name: `Unpin “${lebron}”` }).click()
  await expect(history(page).getByRole('button', { name: `Pin “${lebron}”` })).toBeVisible()
  await history(page).getByRole('button', { name: `Pin “${lebron}”` }).click()

  // ✕ forgets it, here and in Recent, also after a reload.
  const curry = 'Stephen Curry assists last 10 games'
  await history(page).getByRole('button', { name: `Remove “${curry}”` }).click()
  await expect(history(page).getByRole('link', { name: curry })).toHaveCount(0)
  await expect(dayHeadings(page)).toHaveText(['Today', 'Mon 14 Dec'])
  await page.reload()
  await expect(history(page).getByRole('link')).toHaveText([lebron, 'Jayson Tatum rebounds last 10 games'])

  // A click on the question asks StatMuse, as in Recent.
  await expect(history(page).getByRole('link', { name: lebron })).toHaveAttribute('href', 'https://www.statmuse.com/nba/ask/lebron-james-points-last-10-games')
  await expect(history(page).getByRole('link', { name: lebron })).toHaveAttribute('target', '_blank')

  // Edit opens it in the builder and leaves the History page.
  await day(page, 'Mon 14 Dec').getByRole('button', { name: 'Edit' }).click()
  await expect(history(page)).toHaveCount(0)
  await expect(question(page)).toHaveText('Jayson Tatum rebounds last 10 games')
  await expect(page).not.toHaveURL(/#history/)
  await expect(pinned(page).getByRole('link')).toHaveText([lebron])
  await expect(recent(page).getByRole('link')).toHaveText(['Jayson Tatum rebounds last 10 games'])
  // Back returns to the History page.
  await page.goBack()
  await expect(history(page)).toBeVisible()
})

test('a header place leaves the History page for the builder', async ({ page }) => {
  await seedSaved(page, MANY)
  await viewMore(page).click()
  await page.getByTestId('where-player').click()
  await expect(history(page)).toHaveCount(0)
  await expect(recent(page)).toBeVisible()
  await expect(page).not.toHaveURL(/#history/)
})

test('the 301st search drops the oldest unpinned one; pinned ones stay', async ({ page }) => {
  const full = Array.from({ length: 300 }, (_, i) => seed(`Player ${i}`, 'points', at(17, 12) - i * 60_000))
  await seedSaved(page, full, [seed('Pinned Player', 'points', at(1))])
  await page.getByRole('combobox', { name: 'Player', exact: true }).fill('Jalen Brunson')
  const asked = await question(page).textContent()
  const popup = page.waitForEvent('popup')
  await page.getByRole('region', { name: 'Your question' }).getByRole('link', { name: /Ask StatMuse/ }).click()
  await (await popup).close()

  const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('smb.recent') ?? '[]') as { question: string }[])
  expect(kept).toHaveLength(300)
  expect(kept[0]?.question).toBe(asked)
  expect(kept.map((k) => k.question)).not.toContain('Player 299 points last 10 games')
  expect(kept.at(-1)?.question).toBe('Player 298 points last 10 games')

  await viewMore(page).click()
  await expect(page.getByTestId('history-count')).toHaveText('301 searches · the last 300 are kept')
  await expect(history(page).getByRole('link', { name: 'Pinned Player points last 10 games' })).toBeVisible()
})

test.describe('at 1280 px', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('the page scrolls inside, nothing sideways; each row on one line', async ({ page }) => {
    await seedSaved(page, MANY)
    await viewMore(page).click()
    const sizes = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, view: innerWidth, pageScroll: document.documentElement.scrollHeight - innerHeight }))
    expect(sizes.doc).toBeLessThanOrEqual(sizes.view)
    expect(sizes.pageScroll).toBeLessThanOrEqual(0)
    const last = history(page).getByRole('listitem').last()
    await last.scrollIntoViewIfNeeded()
    await expect(last).toBeInViewport()
    const link = (await history(page).getByRole('link').first().boundingBox())!
    const edit = (await history(page).getByRole('button', { name: 'Edit' }).first().boundingBox())!
    expect(Math.abs(link.y + link.height / 2 - (edit.y + edit.height / 2))).toBeLessThan(4)
  })
})
