import { expect, test, type Page } from './test.js'

/**
 * SM-21: the player's photo and shirt number (or the team's logo) in the
 * question box. The data is ESPN's, synced into the build
 * (scripts/sync-faces.mjs). ESPN's pictures are stubbed with a tiny image so
 * the local suite needs no outside site; the @live test loads the real one.
 */

/** A 1x1 PNG. */
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64')

const playerBox = (page: Page) => page.getByRole('combobox', { name: 'Player', exact: true })
const card = (page: Page) => page.getByRole('region', { name: 'Your question' })
const photo = (page: Page) => page.getByTestId('question-photo')
const number = (page: Page) => page.getByTestId('shirt-number')
const picture = (page: Page) => page.getByTestId('question-picture')

test.use({ viewport: { width: 1280, height: 800 } })

test.beforeEach(async ({ context }) => {
  await context.route('https://www.statmuse.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '<title>stub</title>' }))
})

test('pick a player: his photo and shirt number are on his card, and nothing moves', { tag: '@live' }, async ({ page, context }) => {
  // First without the data (its file answers with an error): the card keeps the photo's room.
  await context.route('**/assets/faces-*.js', (route) => route.fulfill({ contentType: 'text/javascript', body: 'throw new Error("test: no faces")' }))
  // Waits until the page asked for the file, so the check below is not just early.
  await Promise.all([page.waitForResponse('**/assets/faces-*.js'), page.goto('/?player=Franz+Wagner')])
  await expect(page.getByTestId('bio-line')).not.toBeEmpty()
  await expect(photo(page)).toHaveCount(0)
  const before = await card(page).boundingBox()

  // Then with it, picking him from the list as a person would. The real photo, from ESPN.
  await context.unroute('**/assets/faces-*.js')
  await page.goto('/')
  await playerBox(page).click()
  await playerBox(page).pressSequentially('franz wag')
  await page.getByRole('listbox', { name: 'Players and teams', exact: true }).getByRole('option', { name: 'Franz Wagner' }).click()
  await expect(page.getByTestId('question')).toHaveText('Franz Wagner stats')

  await expect(number(page)).toHaveText('#22')
  await expect(photo(page)).toHaveAttribute('alt', 'Photo of Franz Wagner')
  await expect(photo(page)).toHaveAttribute('src', /headshots\/nba\/players\/full\/4566434\.png/)
  await expect.poll(() => photo(page).evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)

  // The same size as without it, and the photo is inside his card.
  expect(await card(page).boundingBox()).toEqual(before)
  const pic = (await photo(page).boundingBox())!
  const his = (await page.getByTestId('bio').boundingBox())!
  expect(pic.x).toBeGreaterThanOrEqual(his.x)
  expect(pic.x + pic.width).toBeLessThanOrEqual(his.x + his.width)
  expect(pic.height).toBe(68)
})

test.describe('with ESPN pictures stubbed', () => {
  test.beforeEach(async ({ context }) => {
    await context.route('https://a.espncdn.com/**', (route) => route.fulfill({ contentType: 'image/png', body: PNG }))
  })

  test('a roster player ESPN has no photo or number for: no picture', async ({ page }) => {
    // Made up: who has none changes with the daily update (SM-47).
    await page.route(/\/assets\/faces-.*\.js$/, async (route) => {
      const response = await route.fetch()
      const body = (await response.text()).replace(/(Franz Wagner["'`]:)\{[^}]*\}/, '$1{}')
      expect(body).toMatch(/Franz Wagner["'`]:\{\}/)
      await route.fulfill({ response, body })
    })
    await page.goto('/?player=Franz+Wagner')
    await expect(page.getByTestId('bio-line')).toBeVisible()
    await expect(photo(page)).toHaveCount(0)
    await expect(number(page)).toHaveCount(0)
  })

  test('a retired player (on no roster): no picture, no number', async ({ page }) => {
    await page.goto('/?player=Kobe+Bryant')
    await expect(page.getByTestId('question')).toHaveText('Kobe Bryant stats')
    await expect(photo(page)).toHaveCount(0)
    await expect(number(page)).toHaveCount(0)
    // The same box with a roster player does show one: the check above is not empty.
    await playerBox(page).fill('Franz Wagner')
    await expect(number(page)).toHaveText('#22')
  })

  test('a photo that does not load is hidden, and the number stays', async ({ page, context }) => {
    await context.route('https://a.espncdn.com/**', (route) => route.abort())
    await page.goto('/?player=Franz+Wagner')
    await expect(number(page)).toHaveText('#22')
    await expect(photo(page)).toHaveCount(0)
  })

  test('Team leaders: the team logo, no number', async ({ page }) => {
    await page.goto('/?mode=leaders&team=Warriors')
    await expect(photo(page)).toHaveAttribute('alt', 'Warriors logo')
    await expect(photo(page)).toHaveAttribute('src', /teamlogos\/nba\/500\/gs\.png/)
    await expect(number(page)).toHaveCount(0)
  })

  test('SM-25: League (NBA) shows the NBA logo; clearing the team removes it', { tag: '@live' }, async ({ page }) => {
    await page.goto('/?mode=leaders&team=NBA')
    await expect(photo(page)).toHaveAttribute('alt', 'NBA logo')
    await expect(photo(page)).toHaveAttribute('src', /teamlogos\/leagues\/500\/nba\.png/)
    await expect(number(page)).toHaveCount(0)
    await page.getByRole('button', { name: 'Clear all' }).click()
    await expect(picture(page)).toHaveCount(0)
  })

  test("the 'copied' note sits left of his card, and of a team's logo", async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto('/?player=Franz+Wagner')
    await expect(number(page)).toBeVisible()
    await page.getByRole('button', { name: 'Copy question' }).click()
    const toast = (await page.getByText('Question copied').boundingBox())!
    const his = (await page.getByTestId('bio').boundingBox())!
    expect(toast.x + toast.width).toBeLessThanOrEqual(his.x)
    await page.goto('/?mode=leaders&team=Warriors')
    await page.getByRole('button', { name: 'Copy question' }).click()
    const note = (await page.getByText('Question copied').boundingBox())!
    expect(note.x + note.width).toBeLessThanOrEqual((await picture(page).boundingBox())!.x)
  })
})
