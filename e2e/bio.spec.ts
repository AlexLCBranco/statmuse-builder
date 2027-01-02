import type { Locator } from '@playwright/test'

import { payHover, payPart, payText, withoutPay } from './pay.js'
import { expect, SEASON_URL, test, type Page } from './test.js'

/**
 * SM-4, SM-51: the player's card right of the question, and the box it opens
 * with his draft spot, college and hometown. The data is ESPN's, synced into the build (scripts/sync-bios.mjs),
 * so these tests read the real synced records; the last test checks one of
 * them against ESPN itself (live runs only).
 */

test.beforeEach(async ({ context, page }) => {
  // SM-26: ages are worked out on the day; the tests' day is fixed so they stay true after a birthday.
  await page.clock.setFixedTime(new Date('2026-12-17T12:00:00'))
  await context.route('https://www.statmuse.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '<title>stub</title>' }))
  await page.goto('/')
})

const playerBox = (page: Page) => page.getByRole('combobox', { name: 'Player', exact: true })
const bio = (page: Page) => page.getByTestId('bio')
const line = (page: Page) => page.getByTestId('bio-line')
const details = (page: Page) => page.getByTestId('bio-details')
const more = (page: Page) => page.getByRole('button', { name: /^More about / })

// ---- SM-51: the header in two zones ----

for (const [width, height] of [[1900, 870], [1280, 800]] as const)
  test(`SM-51: at ${width}px his card stands right of the question, with the essentials`, width === 1900 ? { tag: '@live' } : {}, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/?player=Luka+Doncic&view=gamelog&period=last+5+games')
    await expect(line(page)).toHaveText(new RegExp(`^#\\d+·[A-Z]{3}·27\\d+(st|nd|rd|th) year${payPart('Luka Doncic').replace(/[$.]/g, '\\$&')}$`))
    await expect(page.getByTestId('bio-season')).toHaveText(process.env.BASE_URL ? /^min[\d.]+pts[\d.]+reb[\d.]+ast[\d.]+$/ : 'min31.2pts18.4reb10.1ast6.3')
    const his = (await bio(page).boundingBox())!
    expect(his.width).toBeCloseTo(240, 0)
    // Right of everything in the left zone.
    for (const part of [page.getByTestId('question'), page.getByTestId('question-url'), page.getByTestId('sites'), ...(await page.getByTestId('actions').locator('> *').all())]) {
      const box = (await part.boundingBox())!
      expect(box.x + box.width).toBeLessThanOrEqual(his.x)
    }
    expect(Math.abs(his.y - (await page.locator('#question-label').boundingBox())!.y)).toBeLessThan(5)
    // Each line of facts is one line, and nothing is cut.
    expect((await line(page).boundingBox())!.height).toBeLessThanOrEqual(49)
    expect(await bio(page).evaluate((el) => [el, ...el.querySelectorAll('*')].filter((c) => c.clientWidth > 0 && c.scrollWidth > c.clientWidth + 1).length)).toBe(0)
  })

test('SM-51: a question with no player has no card, and the left zone takes the width', async ({ page }) => {
  await page.setViewportSize({ width: 1900, height: 870 })
  const room = () => page.getByRole('region', { name: 'Your question' }).evaluate((el) => el.clientWidth - 40 - (el.firstElementChild as HTMLElement).offsetWidth)
  for (const at of ['/', '/?player=Warriors', '/?player=Michael+Jordan', '/?mode=leaders&team=Warriors']) {
    await page.goto(at)
    await expect(page.getByTestId('question')).toBeVisible()
    await expect(bio(page)).toHaveCount(0)
    expect(await room(), at).toBe(0)
  }
  await page.goto('/?player=Luka+Doncic')
  await expect(bio(page)).toBeVisible()
  expect(await room()).toBe(256)
})

test.describe('at 1280x800', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('SM-24: his team now is on the card; a click shows that team\'s leaders', { tag: '@live' }, async ({ page }) => {
    await playerBox(page).fill('Victor Wembanyama')
    const team = page.getByTestId('bio-team')
    await expect(team).toHaveText('SAS')
    await expect(team).toHaveAttribute('title', 'Show the Spurs team leaders')
    await team.click()
    await expect(page).toHaveURL(/mode=leaders/)
    await expect(page.getByRole('combobox', { name: 'Team', exact: true })).toHaveValue('Spurs')
    await expect(bio(page)).toHaveCount(0)
  })

  test('SM-24: his pay this season follows his team, the hover and the details say it in full', { tag: '@live' }, async ({ page }) => {
    await playerBox(page).fill('Victor Wembanyama')
    await playerBox(page).blur()
    const pay = page.getByTestId('bio-pay')
    await expect(pay).toHaveText(payText('Victor Wembanyama'))
    await expect(pay).toHaveAttribute('title', `${payHover('Victor Wembanyama')} Click to see his whole contract on Salary Swish.`)
    await more(page).click()
    await expect(details(page)).toContainText(payHover('Victor Wembanyama').split(' His deal')[0]!)

    // No salary in the data: no pay at all, not "$0".
    await playerBox(page).fill(withoutPay(['Jalen Duren', 'Cam Thomas', 'Gabe Vincent', 'Nick Richards', 'Pat Spencer', 'Tacko Fall']))
    await expect(page.getByTestId('bio-team')).toBeVisible()
    await expect(page.getByTestId('bio-pay')).toHaveCount(0)
    await expect(line(page)).not.toContainText('$')
    await expect(line(page)).not.toHaveText(/··/)
  })

  test('SM-43: the years left follow his pay, and a click opens his whole contract', { tag: '@live' }, async ({ page, context }) => {
    await context.route('https://www.salaryswish.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '<title>stub</title>' }))
    const pay = page.getByTestId('bio-pay')
    await playerBox(page).fill('Shai Gilgeous-Alexander')
    await playerBox(page).blur()
    await expect(pay).toHaveText(payText('Shai Gilgeous-Alexander'))
    await expect(pay).toHaveAttribute('title', `${payHover('Shai Gilgeous-Alexander')} Click to see his whole contract on Salary Swish.`)
    const popup = page.waitForEvent('popup')
    await pay.click()
    expect((await popup).url()).toBe('https://www.salaryswish.com/players/shai-gilgeousalexander')
    // The button in Other sites stays, and opens the same page.
    await expect(page.getByTestId('site-salaryswish')).toHaveAttribute('href', 'https://www.salaryswish.com/players/shai-gilgeousalexander')
  })

  test('the full details open on hover, and stay open from the button', async ({ page }) => {
    await playerBox(page).fill('Stephen Curry')
    await playerBox(page).blur()
    await expect(line(page)).toBeVisible()
    await expect(details(page)).toHaveCount(0)

    // Hover: open while the mouse is on the line or in the box, closed after.
    await line(page).hover()
    await expect(details(page)).toBeVisible()
    await expect(details(page)).toContainText('Stephen Curry')
    await expect(details(page)).toContainText('2009: round 1, pick 7, by the Golden State Warriors.')
    await expect(details(page)).toContainText('Davidson, 2007-08: 25.9 points, 4.6 rebounds, 2.9 assists a game.')
    await expect(details(page)).toContainText('Akron, OH.')
    await expect(details(page).getByRole('link', { name: /Every pick of the 2009 draft/ })).toHaveAttribute('href', 'https://www.espn.com/nba/draft/rounds/_/season/2009')
    // SM-49: Basketball-Reference stays as a second, smaller link.
    const careers = details(page).getByRole('link', { name: /career stats of this class/ })
    await expect(careers).toHaveAttribute('href', 'https://www.basketball-reference.com/draft/NBA_2009.html')
    await expect(careers).toHaveAttribute('target', '_blank')
    const size = (link: Locator) => link.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
    expect(await size(careers)).toBeLessThan(await size(details(page).getByRole('link', { name: /Every pick of the 2009 draft/ })))
    // One link per college season: three Davidson teams.
    await expect(details(page).getByRole('link', { name: /His teammates that season/ })).toHaveCount(3)
    await details(page).getByRole('link', { name: /His teammates that season/ }).last().hover()
    await expect(details(page)).toBeVisible()
    // Inside the window, on top of the page, and the page did not grow.
    const box = (await details(page).boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(1280)
    expect(box.y + box.height).toBeLessThanOrEqual(800)
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBe(0)
    await page.getByText('Your question').hover()
    await expect(details(page)).toHaveCount(0)

    // The button: stays open without the mouse on it; Escape or a click outside closes.
    await more(page).click()
    await page.getByText('Your question').hover()
    await expect(details(page)).toBeVisible()
    await expect(more(page)).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Escape')
    await expect(details(page)).toHaveCount(0)
    await more(page).click()
    await page.getByText('Your question').click()
    await expect(details(page)).toHaveCount(0)
  })

  test('only a roster player in Player mode gets the card', async ({ page }) => {
    await expect(bio(page)).toHaveCount(0)
    // Half-typed, unknown, a team: nothing.
    for (const typed of ['LeBron Jam', 'Michael Jordan', 'Lakers']) {
      await playerBox(page).fill(typed)
      await expect(bio(page), typed).toHaveCount(0)
    }
    await playerBox(page).fill('LeBron James')
    await expect(line(page)).toHaveText(/^#\d+·[A-Z]{3}·4124th year/)
    // Game by game: the same player, the same line.
    await page.getByRole('group', { name: 'How', exact: true }).getByRole('button', { name: 'Game by game' }).click()
    await expect(line(page)).toHaveText(/^#\d+·[A-Z]{3}·4124th year/)
    // Team leaders: no player, no line.
    await page.getByTestId('where-leaders').click()
    await expect(bio(page)).toHaveCount(0)
  })

  test('the data loads only after a player is picked, and nothing jumps when it lands', async ({ page }) => {
    const requested: string[] = []
    page.on('request', (request) => {
      if (/\/assets\/bios-/.test(request.url())) requested.push(request.url())
    })
    await page.goto('/')
    await playerBox(page).pressSequentially('LeBron Jam')
    await page.waitForTimeout(300)
    // Typing and searching never wait for it: it was not even asked for.
    expect(requested).toEqual([])
    await playerBox(page).pressSequentially('es')
    await expect(line(page)).toBeVisible()
    expect(requested).toHaveLength(1)

    // A link with a player: the card is there from the first paint, so the line landing moves nothing.
    await page.addInitScript(() => {
      const w = window as { __cls?: number }
      w.__cls = 0
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
          if (!entry.hadRecentInput) w.__cls! += entry.value
        }
      }).observe({ type: 'layout-shift', buffered: true })
    })
    for (const url of ['/?player=Jalen+Brunson', '/?player=Shai+Gilgeous-Alexander&vs=Giannis+Antetokounmpo']) {
      await page.goto(url)
      await expect(line(page)).toBeVisible()
      await page.waitForTimeout(300)
      expect(await page.evaluate(() => (window as { __cls?: number }).__cls ?? 0), url).toBeLessThan(0.02)
    }
  })
})

// ---- SM-41: his birthday, and his numbers this season ----

test.describe('SM-41 at 1280x800', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  const season = (page: Page) => page.getByTestId('bio-season')

  test('his birthday and his season in whole words are in the box', { tag: '@live' }, async ({ page }) => {
    await playerBox(page).fill('Victor Wembanyama')
    await playerBox(page).blur()
    await expect(page.getByTestId('bio-age')).toHaveText('22')
    await expect(page.getByTestId('bio-age')).toHaveAttribute('title', 'Born January 4, 2004: he is 22.')
    await expect(season(page)).toHaveAttribute('title', /Each game: [\d.]+ minutes/)
    await more(page).click()
    await expect(details(page)).toContainText('Born January 4, 2004: he is 22.')
    await expect(page.getByTestId('bio-season-text')).toContainText(/Each game: [\d.]+ minutes, [\d.]+ points, [\d.]+ rebounds and [\d.]+ assists\. He makes [\d.]+% of all his shots \(FG\)/)
  })

  test('no games yet: it says so; ESPN not answering: dashes, nothing moves', async ({ page, context }) => {
    const headers = { 'access-control-allow-origin': '*' }
    await context.route(SEASON_URL, (route) => route.fulfill({ status: 404, json: { error: { code: 404 } }, headers }))
    await playerBox(page).fill('Victor Wembanyama')
    await expect(season(page)).toHaveText('No games yet this season')
    const height = (await bio(page).boundingBox())!.height

    await context.route(SEASON_URL, (route) => route.abort())
    await page.reload()
    await expect(line(page)).toBeVisible()
    await page.waitForTimeout(300)
    await expect(season(page)).toHaveText('min–pts–reb–ast–')
    expect((await bio(page).boundingBox())!.height).toBe(height)
  })

  test('ESPN is asked only once a player is picked, and once per player', async ({ page }) => {
    const asked: string[] = []
    page.on('request', (request) => {
      if (request.url().includes('sports.core.api.espn.com')) asked.push(request.url())
    })
    await playerBox(page).fill('Victor Wemb')
    await page.waitForTimeout(300)
    expect(asked).toEqual([])
    for (const name of ['Victor Wembanyama', 'LeBron James', 'Victor Wembanyama']) {
      await playerBox(page).fill(name)
      await expect(season(page)).toContainText('18.4')
    }
    expect(asked.map((url) => url.match(/seasons\/(\d+)\/types\/2\/athletes\/(\d+)/)?.slice(1))).toEqual([['2027', '5104157'], ['2027', '1966']])
  })
})

// ---- SM-47: the data updates itself once a day ----

test('SM-47: the box ends with the day the data is from', { tag: '@live' }, async ({ page }) => {
  await playerBox(page).fill('Stephen Curry')
  await playerBox(page).blur()
  await more(page).click()
  await expect(details(page).locator(':scope > div').last()).toHaveText(/^UpdatedData from \d{1,2} [A-Z][a-z]{2}\. The app looks for new data once a day\.\s*$/)
})

// ---- SM-48: does he have kids ----

test('SM-48: Kids starts at "?", one click saves it for that player, and a link searches it', { tag: '@live' }, async ({ page, context }) => {
  await context.route('https://www.google.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '<title>stub</title>' }))
  const kids = page.getByTestId('bio-kids')
  const picked = kids.getByRole('button', { pressed: true })
  const show = async (name: string) => {
    await playerBox(page).fill(name)
    await playerBox(page).blur()
    // Off the old player's box first: it went away under the mouse.
    await page.mouse.move(1, 1)
    await line(page).hover()
    await expect(details(page)).toContainText(name)
  }
  await show('Stephen Curry')
  await expect(kids.getByRole('button')).toHaveText(['yes', 'no', '?'])
  await expect(picked).toHaveText('?')
  // Near the top, so a long box never pushes it off the screen.
  const labels = await details(page).locator('[class*="label"]').allTextContents()
  expect(labels.slice(labels.indexOf('Age'), labels.indexOf('Draft') + 1)).toEqual(['Age', 'NBA', 'Kids', 'Draft'])
  const link = kids.getByRole('link', { name: 'search' })
  await expect(link).toHaveAttribute('href', 'https://www.google.com/search?q=Stephen+Curry+children')

  await kids.getByRole('button', { name: 'yes' }).click()
  await expect(picked).toHaveText('yes')
  // Saved for him, not for the next player.
  await show('LeBron James')
  await expect(picked).toHaveText('?')
  await kids.getByRole('button', { name: 'no', exact: true }).click()

  await page.reload()
  await show('Stephen Curry')
  await expect(picked).toHaveText('yes')
  await show('LeBron James')
  await expect(picked).toHaveText('no')

  // The link stays after an answer, and opens in a new tab.
  const popup = page.waitForEvent('popup')
  await link.click()
  expect((await popup).url()).toBe('https://www.google.com/search?q=LeBron+James+children')

  // Back to "?": forgotten.
  await line(page).hover()
  await kids.getByRole('button', { name: '?' }).click()
  await page.reload()
  await show('LeBron James')
  await expect(picked).toHaveText('?')
})

// ---- SM-31: the TEAMS line in the details ----

test.describe('SM-31 at 1280x800', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('the details list every team he played for and how he got there, between DRAFT and COLLEGE', { tag: '@live' }, async ({ page }) => {
    await playerBox(page).fill("De'Aaron Fox")
    await playerBox(page).blur()
    await more(page).click()
    const stints = details(page).getByTestId('bio-stint')
    await expect(stints).toHaveText([
      'TeamsSacramento Kings, 2017-18 to 2024-25: drafted (round 1, pick 5).',
      'San Antonio Spurs, 2024-25 to now: traded there in February 2025.',
    ])
    // Between DRAFT and COLLEGE.
    const labels = await details(page).locator('[class*="label"]').allTextContents()
    // SM-32: the link to every trade and signing comes after the teams, with no label of its own.
    expect(labels.slice(labels.indexOf('Draft'), labels.indexOf('College') + 1)).toEqual(['Draft', 'Teams', '', '', 'College'])
  })

  test('a stint the sources cannot explain shows a dash, with a hover that says why', async ({ page }) => {
    await playerBox(page).fill('LeBron James')
    await playerBox(page).blur()
    await more(page).click()
    const heat = details(page).getByTestId('bio-stint').filter({ hasText: 'Miami Heat' })
    await expect(heat).toHaveText('Miami Heat, 2010-11 to 2013-14: —')
    await expect(heat).toHaveAttribute('title', 'The sources do not say how he got to this team.')
    await expect(details(page).getByTestId('bio-stint').first()).toHaveText('TeamsCleveland Cavaliers, 2003-04 to 2009-10: drafted (round 1, pick 1).')
  })
})

// ---- SM-33: his stats against the teams near his hometown ----

test.describe('SM-33 at 1280x800', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  test('the FROM line links to his stats vs his hometown team on StatMuse', { tag: '@live' }, async ({ page }) => {
    await playerBox(page).fill("De'Aaron Fox")
    await playerBox(page).blur()
    await more(page).click()
    const link = details(page).getByTestId('bio-home-link')
    await expect(link).toHaveText('His stats vs the Rockets ↗')
    await expect(link).toHaveAttribute('href', 'https://www.statmuse.com/nba/ask/deaaron-fox-stats-vs-rockets')
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(details(page)).toContainText('Houston, TX. His stats vs the Rockets')
  })

  test('two teams that close get one link each; from abroad, none', async ({ page }) => {
    await playerBox(page).fill('Jalen Brunson')
    await playerBox(page).blur()
    await more(page).click()
    await expect(details(page).getByTestId('bio-home-link')).toHaveText(['His stats vs the Nets ↗', 'His stats vs the Knicks ↗', 'His stats vs the 76ers ↗'])
    await page.keyboard.press('Escape')
    await playerBox(page).fill('Victor Wembanyama')
    await playerBox(page).blur()
    await more(page).click()
    await expect(details(page)).toContainText('France.')
    await expect(details(page).getByTestId('bio-home-link')).toHaveCount(0)
  })
})

// ---- SM-32: every trade and signing, in full ----

test.describe('SM-32 at 1280x800', () => {
  test.use({ viewport: { width: 1280, height: 800 } })

  const moves = (page: Page) => details(page).getByTestId('bio-moves')

  test('under the TEAMS line, a link opens his Transactions on Basketball-Reference', { tag: '@live' }, async ({ page }) => {
    await playerBox(page).fill('James Harden')
    await playerBox(page).blur()
    await more(page).click()
    const link = moves(page).getByRole('link')
    await expect(link).toHaveText('Every trade and signing, in full ↗')
    await expect(link).toHaveAttribute('href', 'https://www.basketball-reference.com/players/h/hardeja01.html#all_transactions')
    await expect(link).toHaveAttribute('target', '_blank')
    await expect(moves(page)).toHaveAttribute('title', /every trade, signing and waiver of James Harden/)
    // Right after his last team.
    const rows = await details(page).locator(':scope > div').evaluateAll((divs) => divs.map((d) => d.getAttribute('data-testid')))
    expect(rows[rows.indexOf('bio-moves') - 1]).toBe('bio-stint')
  })

  test('with no TEAMS line (no NBA games yet), it comes under DRAFT', async ({ page }) => {
    await playerBox(page).fill('Jayden Quaintance')
    await playerBox(page).blur()
    await more(page).click()
    await expect(details(page).getByTestId('bio-stint')).toHaveCount(0)
    await expect(moves(page).getByRole('link')).toHaveAttribute('href', /\/players\/q\/[a-z]+\d{2}\.html#all_transactions$/)
    const labels = await details(page).locator('[class*="label"]').allTextContents()
    expect(labels[labels.indexOf('Draft') + 1]).toBe('')
  })

  test('a player Basketball-Reference has no page for gets its search', async ({ page }) => {
    await playerBox(page).fill('Michael Ajayi')
    await playerBox(page).blur()
    await more(page).click()
    await expect(moves(page).getByRole('link')).toHaveAttribute('href', 'https://www.basketball-reference.com/search/search.fcgi?search=Michael+Ajayi')
    await expect(moves(page)).toHaveAttribute('title', 'Basketball-Reference: pick Michael Ajayi in the list, then scroll down to Transactions.')
  })
})

test('the synced record matches ESPN for Victor Wembanyama (live site only)', { tag: '@live' }, async ({ page, request }) => {
  test.skip(!process.env.BASE_URL, 'asks ESPN, the real source; runs with e2e:prod')
  const response = await request.get('https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba/athletes/5104157?lang=en&region=us')
  expect(response.ok()).toBe(true)
  const athlete = (await response.json()) as {
    fullName: string
    birthPlace?: { city?: string; country?: string }
    draft?: { year: number; round: number; selection: number }
    college?: unknown
    contract?: { salary?: number }
    dateOfBirth?: string
    experience?: { years?: number }
  }
  expect(athlete.fullName).toBe('Victor Wembanyama')
  expect(athlete.draft).toMatchObject({ year: 2023, round: 1, selection: 1 })
  expect(athlete.birthPlace).toMatchObject({ city: 'Paris', country: 'France' })
  expect(athlete.college).toBeUndefined()
  // SM-24: the pay this season (synced 2026-12-16: $16,868,245).
  expect(athlete.contract?.salary).toBe(16_868_245)

  // SM-26: his birth date, and ESPN's count of his NBA seasons (4: he is in his 4th).
  expect(athlete.dateOfBirth?.slice(0, 10)).toBe('2004-01-04')
  expect(athlete.experience?.years).toBe(4)

  // The page says the same.
  await page.setViewportSize({ width: 1366, height: 768 })
  await playerBox(page).fill('Victor Wembanyama')
  await expect(line(page)).toHaveText(new RegExp(`^#\\d+·SAS·22${athlete.experience!.years}th year`))
})
