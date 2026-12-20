import { expect, test, type Page } from './test.js'

/**
 * SM-35: on a computer the site opens with the cursor in the first box, and
 * its list stays shut until a click or a key. (The phone: phone.spec.ts.)
 */

const ASK = 'https://www.statmuse.com/nba/ask/'

test.beforeEach(async ({ context }) => {
  await context.route('https://www.statmuse.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<title>stub</title>' }),
  )
})

const playerBox = (page: Page) => page.getByRole('combobox', { name: 'Player', exact: true })
const teamBox = (page: Page) => page.getByRole('combobox', { name: 'Team', exact: true })
const openLists = (page: Page) => page.getByRole('listbox')

/** One past search, so the empty box has a list it could drop open. */
async function seedRecent(page: Page) {
  await page.goto('/')
  await page.evaluate(() =>
    localStorage.setItem(
      'smb.recent',
      JSON.stringify([{ question: 'Stephen Curry points career', query: { mode: 'player', view: 'averages', player: 'Stephen Curry', stat: 'points', period: 'career' } }]),
    ),
  )
}

test('SM-35: open the site and type: the Player box has it, no click needed', { tag: '@live' }, async ({ page }) => {
  await page.goto('/')
  await expect(playerBox(page)).toBeFocused()
  await page.keyboard.type('luka')
  await expect(playerBox(page)).toHaveValue('luka')
  await expect(page.getByRole('listbox', { name: 'Players and teams' }).getByRole('option').first()).toHaveText('Luka Doncic')
})

test('SM-35: the recent list stays shut on load; a click or the down arrow opens it', async ({ page }) => {
  await seedRecent(page)
  for (const open of [() => playerBox(page).click(), () => page.keyboard.press('ArrowDown')]) {
    await page.goto('/')
    await expect(playerBox(page)).toBeFocused()
    await page.waitForTimeout(200)
    await expect(openLists(page)).toHaveCount(0)
    await open()
    await expect(openLists(page).getByRole('option').first()).toHaveText('Stephen Curry')
  }
})

test('SM-35: in Team leaders the Team box has the cursor, its list shut', async ({ page }) => {
  // A shared link.
  await page.goto('/?mode=leaders')
  await expect(teamBox(page)).toBeFocused()
  await page.waitForTimeout(200)
  await expect(openLists(page)).toHaveCount(0)
  await teamBox(page).click()
  await expect(openLists(page).getByRole('option').first()).toHaveText('League (NBA)')

  // The saved default, on the plain address.
  await page.getByRole('button', { name: 'Default selections' }).click()
  await page.getByRole('button', { name: 'Set current selection as default' }).click()
  await page.goto('/')
  await expect(teamBox(page)).toBeFocused()
  await page.keyboard.type('griz')
  await expect(openLists(page).getByRole('option')).toHaveText(['Grizzlies'])
})

test('SM-35: a link with a question keeps it all, and Ctrl+Enter asks', async ({ page }) => {
  for (const [search, box, slug] of [
    ['?player=Jayson+Tatum&stat=points&period=career', playerBox(page), 'jayson-tatum-points-career'],
    ['?mode=leaders&team=Celtics&stat=points', teamBox(page), 'celtics-points-leaders'],
  ] as const) {
    await page.goto(`/${search}`)
    await expect(box).toBeFocused()
    await expect(openLists(page)).toHaveCount(0)
    const popupPromise = page.waitForEvent('popup')
    await page.keyboard.press('Control+Enter')
    const popup = await popupPromise
    expect(popup.url()).toBe(`${ASK}${slug}`)
    await popup.close()
  }
})
