import { misfits } from './fit.js'
import { expect, test, type Page } from './test.js'

/**
 * SM-50: every screen at the windows the owner uses: his 1280 x 1024 monitor, half of it, half of the big screen,
 * and two sizes between (CalendarKit's `docs/NARROW.md`), plus both sides of where the layout changes. Nothing sideways, nothing on anything else.
 */
const SIZES = [
  [1280, 890],
  [1280, 650],
  [1366, 890],
  [1536, 890],
  [1090, 870],
  [960, 870],
  [960, 650],
  [700, 870],
  [641, 870],
  [640, 870],
  [640, 650],
] as const

const FULL =
  'player=Shai+Gilgeous-Alexander&stat=points&quarter=4th+quarter&court=on+the+road&result=in+wins&opponent=Timberwolves&opponent=Trail+Blazers&opponent=Mavericks' +
  '&vs=Giannis+Antetokounmpo&with=Isaiah+Hartenstein&with=Chet+Holmgren&without=Jalen+Williams&without=Luguentz+Dort&lastN=10'

interface Screen {
  at: string
  /** Shown once the screen is drawn. */
  ready: string
  /** Pressed first: what opens over the page, and how. */
  press?: (page: Page) => Promise<void>
  /** What then floats over it. */
  over?: string
}

const pressMore = (page: Page) => page.getByRole('button', { name: /^More about/ }).click()

/** A phone-wide window shows every site, with nothing to open. */
const pressSites = async (page: Page) => {
  const button = page.getByTestId('sites-more')
  if (await button.isVisible()) await button.click()
}

/** One Swap button with a menu on a small window; a wide one shows both swaps, with nothing to open. */
const pressSwap = async (page: Page) => {
  const button = page.getByTestId('swap-menu')
  if (await button.isVisible()) await button.click()
}

const SCREENS: Record<string, Screen> = {
  'Player, empty': { at: '/', ready: '[data-testid="question"]' },
  'Player, a star': { at: '/?player=Victor+Wembanyama&stat=points', ready: '[data-testid="bio-line"]' },
  'Player, a long name': { at: '/?player=Max+Christie', ready: '[data-testid="bio-line"]' },
  'Player, every filter': { at: `/?${FULL}`, ready: '[data-testid="bio-line"]' },
  'Player, a team': { at: '/?player=Timberwolves', ready: '[data-testid="team-line-text"]' },
  'Player, his box': { at: '/?player=Shai+Gilgeous-Alexander', ready: '[data-testid="bio-line"]', press: pressMore, over: '[data-testid="bio-details"]' },
  'Player, the other sites': { at: '/?player=Shai+Gilgeous-Alexander', ready: '[data-testid="bio-line"]', press: pressSites, over: '[data-testid="sites-list"]' },
  'Player, the swap menu': { at: `/?${FULL}`, ready: '[data-testid="bio-line"]', press: pressSwap, over: '[aria-label="Swap which players"]' },
  'Team leaders, a team': { at: '/?mode=leaders&team=Trail+Blazers&without=Damian+Lillard&with=Scoot+Henderson', ready: '[data-testid="team-line-text"]' },
  'Team leaders, the team box': { at: '/?mode=leaders&team=Timberwolves', ready: '[data-testid="team-line-text"]', press: pressMore, over: '[data-testid="team-details"]' },
  'Team leaders, the league': { at: '/?mode=leaders&team=NBA', ready: '[data-testid="sites"]' },
  History: { at: '/#history', ready: '[data-testid="history"]' },
}

/** Long saved searches, so Recent, Pinned and History have full rows. */
async function seed(page: Page) {
  await page.addInitScript(() => {
    const entry = (i: number, player: string) => ({
      question: `${player} points in the 4th quarter on the road in wins last ${i + 1} games`,
      query: { mode: 'player', view: 'averages', player, stat: 'points' },
      at: Date.now() - i * 40_000_000,
    })
    localStorage.setItem('smb.recent', JSON.stringify(Array.from({ length: 14 }, (_, i) => entry(i, 'Shai Gilgeous-Alexander'))))
    localStorage.setItem('smb.pinned', JSON.stringify(Array.from({ length: 4 }, (_, i) => entry(i, 'Giannis Antetokounmpo'))))
  })
}

/** Scrolls everything that scrolls by most of its height; false when all of it was at its end. */
const scrollOn = (page: Page) =>
  page.evaluate(() => {
    let moved = false
    for (const el of document.querySelectorAll('#root *')) {
      if (el.scrollHeight <= el.clientHeight || !/auto|scroll/.test(getComputedStyle(el).overflowY)) continue
      const before = el.scrollTop
      el.scrollTop += el.clientHeight * 0.8
      if (el.scrollTop > before) moved = true
    }
    return moved
  })

for (const [width, height] of SIZES)
  test(`SM-50: every screen fits a ${width} x ${height} window`, async ({ page }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width, height })
    await seed(page)
    for (const [name, { at, ready, press, over }] of Object.entries(SCREENS)) {
      // A new address after "#" alone would not load the page again.
      await page.goto('about:blank')
      await page.goto(at)
      await expect(page.locator(ready).first(), name).toBeVisible()
      await page.evaluate(() => document.fonts.ready)
      if (press) await press(page)
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${width}x${height} ${name}.png` })
      // From the top to the end, one window at a time: what is under the fold must fit too.
      for (let part = 1, more = true; more; part++) {
        await expect.configure({ soft: true }).poll(() => misfits(page, over), { message: `${name}, part ${part}, at ${width} x ${height}`, timeout: 5_000 }).toEqual([])
        more = await scrollOn(page)
        if (more && process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${width}x${height} ${name} ${part + 1}.png` })
      }
    }
  })

test('SM-50: half a screen keeps the filters near the question', { tag: '@live' }, async ({ page }) => {
  await page.setViewportSize({ width: 960, height: 870 })
  await page.goto('/?player=Victor+Wembanyama')
  await expect(page.getByTestId('bio-line')).toBeVisible()
  await expect(page.getByTestId('question-url')).toHaveAttribute('title', 'https://www.statmuse.com/nba/ask/victor-wembanyama-stats')
  // The filters are near the question: Result is on the first screen, its three choices on one line.
  const result = page.getByRole('group', { name: 'Result' })
  await expect(result).toBeInViewport({ ratio: 1 })
  expect((await result.boundingBox())!.height).toBeLessThan(50)
})
