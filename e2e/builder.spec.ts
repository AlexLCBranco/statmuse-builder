import { readFileSync } from 'node:fs'

import { expect, test, type Locator, type Page } from './test.js'
import { expectEveryListUnderItsBox } from './listPlace.js'
import { expectHeightsAtMost, expectRowsLinedUp, fieldBoxes, showEveryRow } from './rowLayout.js'

const ASK = 'https://www.statmuse.com/nba/ask/'

// Each test gets a fresh browser context, so localStorage (Recent, Pinned)
// starts empty and is thrown away afterwards. StatMuse itself is stubbed out:
// the tests check which URL the new tab opens, not StatMuse's answer.
test.beforeEach(async ({ context, page }) => {
  await context.route('https://www.statmuse.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<title>stub</title>' }),
  )
  await page.goto('/')
})

const question = (page: Page) => page.getByTestId('question')
/** The question card's Ask (narrow windows also have the Ask bar's, SM-13). */
const askLink = (page: Page) => page.getByRole('region', { name: 'Your question' }).getByRole('link', { name: /Ask StatMuse/ })
const recent = (page: Page) => page.getByTestId('recent')
const pinned = (page: Page) => page.getByTestId('pinned')
const group = (page: Page, name: string) => page.getByRole('group', { name, exact: true })
/** A place tab in the header (Player, Team leaders). */
const place = (page: Page, name: string) => page.getByTestId('where-tabs').getByRole('button', { name, exact: true })
const chip = (page: Page, groupName: string, name: string) => group(page, groupName).getByRole('button', { name, exact: true })
const playerBox = (page: Page) => page.getByRole('combobox', { name: 'Player', exact: true })
const teamBox = (page: Page) => page.getByRole('combobox', { name: 'Team', exact: true })
const playerList = (page: Page) => page.getByRole('listbox', { name: 'Players and teams', exact: true })
const teamList = (page: Page) => page.getByRole('listbox', { name: 'Leader teams' })
/** SM-23: the names picked in a box (With, Without, Opponent), as chips. */
const picked = (page: Page, box: string) => page.getByRole('list', { name: `Picked for ${box}`, exact: true }).getByRole('listitem').locator('> span')
const resetButton = (page: Page, row: string) => page.getByRole('button', { name: `Reset ${row}`, exact: true })

/** Presses Ask and closes the (stubbed) StatMuse tab; returns the URL it opened. */
async function ask(page: Page): Promise<string> {
  const popupPromise = page.waitForEvent('popup')
  await askLink(page).click()
  const popup = await popupPromise
  const url = popup.url()
  await popup.close()
  return url
}

interface SeedEntry {
  question: string
  query: Record<string, string>
}

/** Puts searches straight into Recent, the way the app saves them, then opens the start page again. */
async function seedRecent(page: Page, entries: SeedEntry[]) {
  await page.evaluate((list) => localStorage.setItem('smb.recent', JSON.stringify(list)), entries)
  await page.goto('/')
}

const SEEDED: SeedEntry[] = [
  {
    question: 'Stephen Curry three pointers made at home in wins last 5 games',
    query: { mode: 'player', view: 'averages', player: 'Stephen Curry', stat: 'three pointers made', court: 'at home', result: 'in wins', period: 'last 5 games' },
  },
  {
    question: 'Lakers assists leaders this season',
    query: { mode: 'leaders', view: 'averages', team: 'Lakers', stat: 'assists', period: 'this season' },
  },
  {
    question: 'Stephen Curry points career',
    query: { mode: 'player', view: 'averages', player: 'Stephen Curry', stat: 'points', period: 'career' },
  },
  {
    question: 'Nikola Jokic game log last 5 games',
    query: { mode: 'player', view: 'gamelog', player: 'Nikola Jokic', period: 'last 5 games' },
  },
]

test('starts empty: no player, All stats, every filter on Any', async ({ page }) => {
  await expect(playerBox(page)).toHaveValue('')
  await expect(question(page)).toHaveText('Pick a player stats')
  await expect(askLink(page)).toHaveAttribute('aria-disabled', 'true')
  await expect(place(page, 'Player')).toHaveAttribute('aria-current', 'page')
  await expect(chip(page, 'How', 'Averages')).toHaveAttribute('aria-pressed', 'true')
  await expect(chip(page, 'Stat', 'All stats')).toHaveAttribute('aria-pressed', 'true')
  await expect(chip(page, 'Quarter', 'Full game')).toHaveAttribute('aria-pressed', 'true')
  for (const name of ['Court', 'Result', 'Period']) {
    await expect(chip(page, name, 'Any')).toHaveAttribute('aria-pressed', 'true')
  }
  // Nothing to reset yet.
  await expect(page.getByRole('button', { name: /^Reset / })).toHaveCount(0)
})

test('builds a question from a picked player and chips, then saves it to Recent on Ask', { tag: '@live' }, async ({ page }) => {
  // Autocomplete: type part of the name, arrow down, Enter.
  const player = playerBox(page)
  await player.fill('deaa')
  await expect(playerList(page).getByRole('option')).toHaveText(["De'Aaron Fox"])
  await player.press('ArrowDown')
  await expect(playerList(page).getByRole('option', { name: "De'Aaron Fox" })).toHaveAttribute('aria-selected', 'true')
  await player.press('Enter')
  await expect(player).toHaveValue("De'Aaron Fox")
  await expect(page.getByRole('listbox', { name: 'Players', exact: true, includeHidden: true })).toBeHidden()

  await chip(page, 'Stat', 'Points').click()
  await chip(page, 'Quarter', 'Q4').click()
  await chip(page, 'Court', 'Away').click()
  // Type part of a team and press Enter: takes the best match.
  await page.getByRole('combobox', { name: 'Opponent' }).fill('lak')
  await page.getByRole('combobox', { name: 'Opponent' }).press('Enter')
  await chip(page, 'Result', 'Wins').click()
  await chip(page, 'Period', 'Last 5').click()

  const full = "De'Aaron Fox points in the 4th quarter on the road vs Lakers in wins last 5 games"
  const fullUrl = `${ASK}deaaron-fox-points-in-the-4th-quarter-on-the-road-vs-lakers-in-wins-last-5-games`
  await expect(question(page)).toHaveText(full)
  await expect(page.getByTestId('question-url')).toHaveText(fullUrl)
  await expect(askLink(page)).toHaveAttribute('href', fullUrl)

  // "Last N games" overrides the period chip, and un-presses it.
  await page.getByRole('spinbutton', { name: 'Last N games' }).fill('7')
  await expect(question(page)).toHaveText(full.replace('last 5 games', 'last 7 games'))
  await expect(chip(page, 'Period', 'Last 5')).toHaveAttribute('aria-pressed', 'false')
  // Picking a chip again clears the box.
  await chip(page, 'Period', 'Career').click()
  await expect(page.getByRole('spinbutton', { name: 'Last N games' })).toHaveValue('')
  const careerUrl = fullUrl.replace('last-5-games', 'career')
  await expect(askLink(page)).toHaveAttribute('href', careerUrl)

  // Ask opens StatMuse in a new tab and saves the question to Recent.
  await expect(recent(page)).toContainText('Questions you send to StatMuse show up here.')
  expect(await ask(page)).toBe(careerUrl)

  const careerQuestion = full.replace('last 5 games', 'career')
  await expect(recent(page).getByRole('link')).toHaveText([careerQuestion])
  await expect(recent(page).getByRole('link')).toHaveAttribute('href', careerUrl)

  // Recent survives a fresh visit (localStorage)...
  await page.goto('/')
  await expect(recent(page).getByRole('link')).toHaveText([careerQuestion])
  await expect(question(page)).toHaveText('Pick a player stats')
  // ...Edit loads it back into the builder...
  await recent(page).getByRole('button', { name: 'Edit' }).click()
  await expect(question(page)).toHaveText(careerQuestion)
  await expect(chip(page, 'Court', 'Away')).toHaveAttribute('aria-pressed', 'true')
  // ...and ✕ removes it.
  await recent(page).getByRole('button', { name: /Remove/ }).click()
  await expect(recent(page)).toContainText('Questions you send to StatMuse show up here.')
})

test('the new stat chips: steals, blocks, turnovers, minutes', async ({ page }) => {
  await playerBox(page).fill('LeBron James')
  for (const [label, words] of [['Steals', 'steals'], ['Blocks', 'blocks'], ['Turnovers', 'turnovers'], ['Minutes', 'minutes']] as const) {
    await chip(page, 'Stat', label).click()
    await expect(question(page)).toHaveText(`LeBron James ${words}`)
    await expect(askLink(page)).toHaveAttribute('href', `${ASK}lebron-james-${words}`)
  }
  await expect(chip(page, 'Stat', 'PRA')).toHaveCount(0)
})

test('accepts a name that is not in the list, and Enter sends it', async ({ page }) => {
  const player = playerBox(page)
  await player.fill('Michael Jordan')
  await expect(page.getByRole('listbox', { name: 'Players', exact: true, includeHidden: true })).toBeHidden()
  await chip(page, 'Period', 'Career').click()
  await expect(question(page)).toHaveText('Michael Jordan stats career')

  await player.focus()
  const popupPromise = page.waitForEvent('popup')
  await player.press('Enter')
  const popup = await popupPromise
  expect(popup.url()).toBe(`${ASK}michael-jordan-stats-career`)
  await expect(recent(page).getByRole('link')).toHaveText(['Michael Jordan stats career'])
})

test('opponent box: a dropdown you can type into to narrow the teams', async ({ page }) => {
  await playerBox(page).fill('LeBron James')
  const box = page.getByRole('combobox', { name: 'Opponent' })
  const list = page.getByRole('listbox', { name: 'Teams', exact: true })
  const options = list.getByRole('option')

  // Opening it lists every team (SM-23: no "Any team"; an empty box is any team).
  await page.getByRole('button', { name: 'Show all teams' }).click()
  await expect(options).toHaveCount(30)
  await expect(options.first()).toHaveText('76ers')

  // Typing narrows the list, by nickname or city.
  await box.fill('la')
  await expect(options).toHaveText(['Lakers', 'Trail Blazers', 'Clippers'])
  await box.fill('utah')
  await expect(options).toHaveText(['Jazz'])
  await options.first().click()
  await expect(picked(page, 'Opponent')).toHaveText(['Jazz'])
  await expect(box).toHaveValue('')
  await expect(question(page)).toHaveText('LeBron James stats vs Jazz')

  // The first arrow opens the list, without the team already picked; the next moves.
  await box.press('ArrowDown')
  await expect(options).toHaveCount(29)
  await box.press('ArrowDown')
  await box.press('Enter')
  await expect(picked(page, 'Opponent')).toHaveText(['Jazz', '76ers'])

  // A half-typed or unknown name is dropped on leaving the box.
  await box.fill('zzz')
  await expect(list.getByText('No team matches')).toBeVisible()
  await box.blur()
  await expect(box).toHaveValue('')
  await expect(picked(page, 'Opponent')).toHaveText(['Jazz', '76ers'])

  // An exact name typed in counts. Three is the most: the box says so.
  await box.fill('heat')
  await box.blur()
  await expect(picked(page, 'Opponent')).toHaveText(['Jazz', '76ers', 'Heat'])
  await expect(question(page)).toHaveText('LeBron James stats vs Jazz, 76ers and Heat')
  await expect(page.getByText('3 is the most StatMuse answers well')).toBeVisible()
  await expect(box).toHaveAttribute('readonly', '')

  // Backspace in the empty box takes the last one off; each ✕ takes its own.
  await box.focus()
  await box.press('Backspace')
  await expect(picked(page, 'Opponent')).toHaveText(['Jazz', '76ers'])
  await page.getByRole('button', { name: 'Remove Jazz' }).click()
  await expect(question(page)).toHaveText('LeBron James stats vs 76ers')
  // The row's Reset empties the box.
  await resetButton(page, 'Opponent').click()
  await expect(picked(page, 'Opponent')).toHaveCount(0)
  await expect(question(page)).toHaveText('LeBron James stats')
})

test('vs player box: picks an opponent player for a matchup question', async ({ page }) => {
  await playerBox(page).fill('Cooper Flagg')
  await chip(page, 'Stat', 'Points').click()
  await chip(page, 'Period', 'Career').click()

  const vs = page.getByRole('combobox', { name: 'Vs player' })
  await vs.fill('knue')
  await expect(page.getByRole('listbox', { name: 'Opponent players' }).getByRole('option')).toHaveText(['Kon Knueppel'])
  await vs.press('Enter')
  await expect(vs).toHaveValue('Kon Knueppel')
  await expect(question(page)).toHaveText('Cooper Flagg points vs Kon Knueppel career')
  await expect(askLink(page)).toHaveAttribute('href', `${ASK}cooper-flagg-points-vs-kon-knueppel-career`)

  // With a team too, both "vs" parts are kept, team first.
  await page.getByRole('combobox', { name: 'Opponent' }).fill('hornets')
  await page.getByRole('combobox', { name: 'Opponent' }).press('Enter')
  await expect(question(page)).toHaveText('Cooper Flagg points vs Hornets vs Kon Knueppel career')

  // Saved and restored through Recent like every other filter.
  await ask(page)
  await page.getByRole('button', { name: 'Clear all' }).click()
  await expect(vs).toHaveValue('')
  await recent(page).getByRole('button', { name: 'Edit' }).click()
  await expect(vs).toHaveValue('Kon Knueppel')
})

test('without box: a teammate who sat out', async ({ page }) => {
  await playerBox(page).fill('Draymond Green')
  await chip(page, 'Period', 'Career').click()

  const without = page.getByRole('combobox', { name: 'Without' })
  await without.fill('stephen cu')
  await expect(page.getByRole('listbox', { name: 'Teammates' }).getByRole('option')).toHaveText(['Stephen Curry'])
  await without.press('Enter')
  await expect(picked(page, 'Without')).toHaveText(['Stephen Curry'])
  await expect(without).toHaveValue('')
  await expect(question(page)).toHaveText('Draymond Green stats without Stephen Curry career')
  await expect(askLink(page)).toHaveAttribute('href', `${ASK}draymond-green-stats-without-stephen-curry-career`)
})

// ---- SM-20: "With" a teammate ----

test('SM-20: with box: a teammate who played, next to Without', async ({ page }) => {
  await playerBox(page).fill('Jamal Murray')
  await chip(page, 'Period', 'This season').click()

  const withBox = page.getByRole('combobox', { name: 'With', exact: true })
  await expect(withBox).toHaveAttribute('placeholder', 'Who played')
  await withBox.fill('nikola jok')
  await expect(page.getByRole('listbox', { name: 'Teammates who played' }).getByRole('option')).toHaveText(['Nikola Jokic'])
  await withBox.press('Enter')
  await expect(picked(page, 'With')).toHaveText(['Nikola Jokic'])
  await expect(question(page)).toHaveText('Jamal Murray stats with Nikola Jokic this season')
  await expect(askLink(page)).toHaveAttribute('href', `${ASK}jamal-murray-stats-with-nikola-jokic-this-season`)

  // With and Without together: the question says both.
  await page.getByRole('combobox', { name: 'Without' }).fill('Aaron Gordon')
  await page.getByRole('combobox', { name: 'Without' }).press('Enter')
  await expect(question(page)).toHaveText('Jamal Murray stats with Nikola Jokic without Aaron Gordon this season')

  // Saved and restored through Recent.
  await ask(page)
  await page.getByRole('button', { name: 'Clear all' }).click()
  await expect(picked(page, 'With')).toHaveCount(0)
  await recent(page).getByRole('button', { name: 'Edit' }).click()
  await expect(picked(page, 'With')).toHaveText(['Nikola Jokic'])

  // Its own ✕ clears only With.
  await resetButton(page, 'With').click()
  await expect(picked(page, 'With')).toHaveCount(0)
  await expect(question(page)).toHaveText('Jamal Murray stats without Aaron Gordon this season')
  await expect(resetButton(page, 'With')).toHaveCount(0)

  // A team in the Player box takes it too.
  await playerBox(page).fill('Nuggets')
  await resetButton(page, 'Without').click()
  await withBox.fill('Nikola Jokic')
  await withBox.press('Enter')
  await expect(question(page)).toHaveText('Nuggets stats with Nikola Jokic this season')

  // Team leaders has the With box too (SM-36).
  await place(page, 'Team leaders').click()
  await expect(page.getByRole('combobox', { name: 'With', exact: true })).toBeVisible()
})

test('SM-20: Vs player sits next to Opponent; Without and With share the next row (1280px)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.evaluate(() => document.fonts.ready)
  const top = async (name: string) => Math.round((await page.getByRole('combobox', { name, exact: true }).boundingBox())!.y)
  expect(await top('Vs player')).toBe(await top('Opponent'))
  expect(await top('Without')).toBe(await top('With'))
  expect(await top('With')).toBeGreaterThan(await top('Opponent'))
  // Every placeholder is shown whole, not cut off.
  for (const name of ['Opponent', 'Vs player', 'With', 'Without']) {
    const fits = await page.getByRole('combobox', { name, exact: true }).evaluate((el) => {
      const input = el as HTMLInputElement
      const ctx = document.createElement('canvas').getContext('2d')!
      const style = getComputedStyle(input)
      ctx.font = style.font
      return ctx.measureText(input.placeholder).width + parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) <= input.clientWidth
    })
    expect(fits, name).toBe(true)
  }
})

test('SM-37: Without is left of With, in Player and in Team leaders; Tab goes Without then With', { tag: '@live' }, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  const without = page.getByRole('combobox', { name: 'Without', exact: true })
  const withBox = page.getByRole('combobox', { name: 'With', exact: true })
  for (const address of ['/?player=Jamal+Murray', '/?mode=leaders&team=Grizzlies']) {
    await page.goto(address)
    await expect(without).toBeVisible()
    const [left, right] = [(await without.boundingBox())!, (await withBox.boundingBox())!]
    expect(left.x + left.width, address).toBeLessThan(right.x)
    expect(Math.round(left.y), address).toBe(Math.round(right.y))

    // Tab from Without: the next text box is With (its "?" comes first).
    await without.focus()
    const focused = () => page.evaluate(() => [document.activeElement?.tagName, document.activeElement?.id])
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Tab')
      if ((await focused())[0] === 'INPUT') break
    }
    expect(await focused(), address).toEqual(['INPUT', 'with-player'])
  }
})

test('SM-20: StatMuse answers a With question (live site only)', { tag: '@live' }, async ({ page, browser }) => {
  await playerBox(page).fill('Jamal Murray')
  await page.getByRole('combobox', { name: 'With', exact: true }).fill('Nikola Jokic')
  await page.getByRole('combobox', { name: 'With', exact: true }).press('Enter')
  await chip(page, 'Period', 'This season').click()
  const url = (await askLink(page).getAttribute('href'))!
  expect(url).toBe(`${ASK}jamal-murray-stats-with-nikola-jokic-this-season`)
  // Hits the real StatMuse, so only after a deploy (npm run e2e:prod).
  test.skip(!process.env.BASE_URL, 'checks the external site; runs in e2e:prod')
  const live = await browser.newPage()
  await live.goto(url)
  // StatMuse names the teammate it applied: "... in N games with Nikola Jokić ...".
  await expect(live.locator('main')).toContainText(/Jamal Murray .*games with/, { timeout: 30_000 })
  await live.close()
})

const swapButton = (page: Page) => page.getByTestId('swap-vs')

test('Swap players: shows only with both players, swaps them, keeps the filters', async ({ page }) => {
  const vs = page.getByRole('combobox', { name: 'Vs player' })
  // Hidden (not disabled) until both boxes are filled.
  await expect(swapButton(page)).toHaveCount(0)
  await playerBox(page).fill('Luka Doncic')
  await expect(swapButton(page)).toHaveCount(0)
  await playerBox(page).fill('')
  await vs.fill('Devin Booker')
  await expect(swapButton(page)).toHaveCount(0)
  await playerBox(page).fill('Luka Doncic')
  await expect(swapButton(page)).toBeVisible()
  await expect(swapButton(page)).not.toHaveAttribute('aria-disabled')

  // It sits right after Clear all.
  const after = await page.getByRole('button', { name: 'Clear all' }).evaluate((el) => el.nextElementSibling?.textContent)
  expect(after).toBe('⇄ Devin Booker vs Luka Doncic')

  await chip(page, 'Stat', 'Points').click()
  await chip(page, 'Result', 'Wins').click()
  await chip(page, 'Period', 'Career').click()
  await expect(question(page)).toHaveText('Luka Doncic points vs Devin Booker in wins career')

  await swapButton(page).click()
  await expect(playerBox(page)).toHaveValue('Devin Booker')
  await expect(vs).toHaveValue('Luka Doncic')
  await expect(question(page)).toHaveText('Devin Booker points vs Luka Doncic in wins career')
  await expect(page.getByTestId('question-url')).toHaveText(`${ASK}devin-booker-points-vs-luka-doncic-in-wins-career`)
  await expect(askLink(page)).toHaveAttribute('href', `${ASK}devin-booker-points-vs-luka-doncic-in-wins-career`)
  await expect(page.getByTestId('site-rotations')).toHaveAttribute('href', `${ROTATIONKIT}#/player?name=Devin%20Booker`)
  await expect(chip(page, 'Stat', 'Points')).toHaveAttribute('aria-pressed', 'true')
  await expect(chip(page, 'Result', 'Wins')).toHaveAttribute('aria-pressed', 'true')
  await expect(chip(page, 'Period', 'Career')).toHaveAttribute('aria-pressed', 'true')

  // Ask sends the swapped question.
  expect(await ask(page)).toBe(`${ASK}devin-booker-points-vs-luka-doncic-in-wins-career`)

  // Never in Team leaders mode, even though both values are kept.
  await place(page, 'Team leaders').click()
  await expect(swapButton(page)).toHaveCount(0)
  await place(page, 'Player').click()
  await expect(swapButton(page)).toBeVisible()

  // Emptying either box hides it again.
  await vs.fill('')
  await expect(swapButton(page)).toHaveCount(0)
})

test('a team in the Player box: team stats with every filter', async ({ page }) => {
  await playerBox(page).fill('timb')
  const list = playerList(page)
  await expect(list.getByRole('option').first()).toHaveText('TimberwolvesTeam')
  await list.getByRole('option', { name: 'Timberwolves', exact: true }).click()
  await expect(playerBox(page)).toHaveValue('Timberwolves')
  await chip(page, 'Period', 'This season').click()
  await page.getByRole('combobox', { name: 'Without' }).fill('Anthony Edwards')
  await page.getByRole('combobox', { name: 'Without' }).press('Enter')
  await expect(question(page)).toHaveText('Timberwolves stats without Anthony Edwards this season')
  expect(await ask(page)).toBe(`${ASK}timberwolves-stats-without-anthony-edwards-this-season`)
  // Rotations goes to the team page, not a player called "Timberwolves".
  await expect(page.getByTestId('site-rotations')).toHaveAttribute('href', `${ROTATIONKIT}#/team/MIN`)

  // Every filter is still offered with a team subject.
  for (const name of ['Stat', 'Quarter', 'Court', 'Result', 'Period']) await expect(group(page, name)).toBeVisible()
  for (const name of ['Opponent', 'Vs player', 'Without']) await expect(page.getByRole('combobox', { name })).toBeVisible()

  // Players still come up, and Enter on a partial name takes the best match.
  await playerBox(page).fill('lebr')
  await expect(playerList(page).getByRole('option').first()).toHaveText('LeBron James')
  await playerBox(page).fill('celt')
  await playerBox(page).press('Enter')
  await expect(playerBox(page)).toHaveValue('Celtics')
  // Enter on a full team name sends it.
  const popupPromise = page.waitForEvent('popup')
  await playerBox(page).press('Enter')
  const popup = await popupPromise
  expect(popup.url()).toBe(`${ASK}celtics-stats-without-anthony-edwards-this-season`)
  await popup.close()

  // Any typed team name works, in any case.
  await playerBox(page).fill('trail blazers')
  await playerBox(page).blur()
  await expect(question(page)).toHaveText('trail blazers stats without Anthony Edwards this season')

  // Team leaders mode is unchanged: the team's top players.
  await place(page, 'Team leaders').click()
  await teamBox(page).fill('Timberwolves')
  await teamBox(page).press('Enter')
  await expect(question(page)).toHaveText('Timberwolves points leaders without Anthony Edwards this season')
})

test('team leaders mode: builds a leaders question and sends it', async ({ page }) => {
  // Filters set in player mode are kept when switching.
  await playerBox(page).fill('Jayson Tatum')
  await chip(page, 'Quarter', 'Q4').click()
  await chip(page, 'Result', 'Wins').click()
  await chip(page, 'Period', 'Last 10').click()
  await page.getByRole('combobox', { name: 'Vs player' }).fill('LeBron James')
  await expect(question(page)).toHaveText('Jayson Tatum stats in the 4th quarter vs LeBron James in wins last 10 games')

  await place(page, 'Team leaders').click()
  // "All stats" became points; no team yet, so nothing can be sent.
  await expect(question(page)).toHaveText('Pick a team points leaders in the 4th quarter in wins last 10 games')
  await expect(askLink(page)).toHaveAttribute('aria-disabled', 'true')
  await expect(chip(page, 'Stat', 'Points')).toHaveAttribute('aria-pressed', 'true')

  // What leaders mode does not offer is hidden.
  await expect(chip(page, 'Stat', 'All stats')).toHaveCount(0)
  await expect(chip(page, 'Stat', 'Turnovers')).toHaveCount(0)
  await expect(chip(page, 'Stat', 'Minutes')).toBeVisible()
  await expect(group(page, 'How')).toHaveCount(0)
  await expect(playerBox(page)).toHaveCount(0)
  await expect(page.getByRole('combobox', { name: 'Vs player' })).toHaveCount(0)

  // The team box lists the league first, then the 30 teams.
  const team = teamBox(page)
  await team.click()
  await expect(teamList(page).getByRole('option')).toHaveCount(31)
  await expect(teamList(page).getByRole('option').first()).toHaveText('League (NBA)')
  await team.fill('bost')
  await expect(teamList(page).getByRole('option')).toHaveText(['Celtics'])
  await team.press('Enter')
  await expect(team).toHaveValue('Celtics')

  const full = 'Celtics points leaders in the 4th quarter in wins last 10 games'
  const fullUrl = `${ASK}celtics-points-leaders-in-the-4th-quarter-in-wins-last-10-games`
  await expect(question(page)).toHaveText(full)
  await expect(page.getByTestId('question-url')).toHaveText(fullUrl)
  await expect(askLink(page)).toHaveAttribute('href', fullUrl)

  // Court and Opponent work here too.
  await chip(page, 'Stat', 'Rebounds').click()
  await chip(page, 'Court', 'Home').click()
  await page.getByRole('combobox', { name: 'Opponent' }).fill('warriors')
  await page.getByRole('combobox', { name: 'Opponent' }).press('Enter')
  await resetButton(page, 'Quarter').click()
  await resetButton(page, 'Result').click()
  await chip(page, 'Period', 'Last season').click()
  const leadersQuestion = 'Celtics rebounds leaders at home vs Warriors last season'
  const leadersUrl = `${ASK}celtics-rebounds-leaders-at-home-vs-warriors-last-season`
  await expect(question(page)).toHaveText(leadersQuestion)

  // Ask and Recent work the same; Enter in the team box sends too.
  expect(await ask(page)).toBe(leadersUrl)
  await expect(recent(page).getByRole('link')).toHaveText([leadersQuestion])
  await expect(recent(page).getByRole('link')).toHaveAttribute('href', leadersUrl)

  // Each mode remembers its own player/team, and the hidden filter comes back.
  await place(page, 'Player').click()
  await expect(playerBox(page)).toHaveValue('Jayson Tatum')
  await expect(page.getByRole('combobox', { name: 'Vs player' })).toHaveValue('LeBron James')
  await expect(question(page)).toHaveText('Jayson Tatum rebounds at home vs Warriors vs LeBron James last season')
  await place(page, 'Team leaders').click()
  await expect(teamBox(page)).toHaveValue('Celtics')

  // Edit from Recent restores a leaders question, mode included.
  await page.getByRole('button', { name: 'Clear all' }).click()
  await expect(question(page)).toHaveText('Pick a team points leaders')
  await place(page, 'Player').click()
  await recent(page).getByRole('button', { name: 'Edit' }).click()
  await expect(place(page, 'Team leaders')).toHaveAttribute('aria-current', 'page')
  await expect(question(page)).toHaveText(leadersQuestion)
})

test('SM-36: Team leaders takes Without and With: the question, the link, the resets; not for the league', { tag: '@live' }, async ({ page, browser }) => {
  await place(page, 'Team leaders').click()
  await teamBox(page).fill('griz')
  await teamBox(page).press('Enter')
  await chip(page, 'Stat', 'Points').click()
  await chip(page, 'Period', 'Last 5').click()
  const without = page.getByRole('combobox', { name: 'Without' })
  await without.fill('Ty Jerome')
  await without.press('Enter')
  await expect(picked(page, 'Without')).toHaveText(['Ty Jerome'])
  await expect(question(page)).toHaveText('Grizzlies points leaders without Ty Jerome last 5 games')
  const url = (await askLink(page).getAttribute('href'))!
  expect(url).toBe(`${ASK}grizzlies-points-leaders-without-ty-jerome-last-5-games`)

  // The help has a leaders example.
  await page.getByRole('button', { name: 'What Without does' }).click()
  await expect(page.getByRole('tooltip')).toContainText('Example: Grizzlies points leaders without Ty Jerome')
  await page.keyboard.press('Escape')

  // With joins in, before Without; a reload (the share link) keeps both.
  const withBox = page.getByRole('combobox', { name: 'With', exact: true })
  await withBox.fill('Cam Spencer')
  await withBox.press('Enter')
  const both = 'Grizzlies points leaders with Cam Spencer without Ty Jerome last 5 games'
  await expect(question(page)).toHaveText(both)
  await page.reload()
  await expect(question(page)).toHaveText(both)

  // No swap here: there is no player in front to swap with.
  await expect(page.getByTestId('swap-with')).toHaveCount(0)

  // The league has no teammates: both boxes go, and come back with a team.
  await teamBox(page).fill('nba')
  await teamBox(page).press('Enter')
  await expect(without).toHaveCount(0)
  await expect(withBox).toHaveCount(0)
  await expect(question(page)).toHaveText('NBA points leaders')
  await teamBox(page).fill('griz')
  await teamBox(page).press('Enter')
  await expect(question(page)).toHaveText(both)

  // The row's ✕ empties one; Clear all empties the rest.
  await resetButton(page, 'With').click()
  await expect(question(page)).toHaveText('Grizzlies points leaders without Ty Jerome last 5 games')
  await page.getByRole('button', { name: 'Clear all' }).click()
  await expect(picked(page, 'Without')).toHaveCount(0)
  await expect(question(page)).toHaveText('Pick a team points leaders')

  // The real StatMuse applies it, so only after a deploy (npm run e2e:prod).
  if (!process.env.BASE_URL) return
  const live = await browser.newPage()
  await live.goto(url)
  await expect(live.locator('main')).toContainText(/for the Grizzlies in the last 5 team games without Ty Jerome/, { timeout: 30_000 })
  await live.close()
})

test('league leaders: "NBA ... leaders", without "last N games"', async ({ page }) => {
  await place(page, 'Team leaders').click()
  await chip(page, 'Period', 'Last 10').click()
  const team = teamBox(page)
  await team.fill('nba')
  await expect(teamList(page).getByRole('option')).toHaveText(['League (NBA)'])
  await team.press('Enter')
  await expect(team).toHaveValue('League (NBA)')

  // StatMuse misreads "last N games" league-wide, so it is not offered.
  await expect(chip(page, 'Period', 'Last 10')).toHaveCount(0)
  await expect(page.getByRole('spinbutton', { name: 'Last N games' })).toHaveCount(0)
  await expect(question(page)).toHaveText('NBA points leaders')

  await chip(page, 'Stat', 'Assists').click()
  await chip(page, 'Period', 'This season').click()
  await expect(question(page)).toHaveText('NBA assists leaders this season')
  await expect(askLink(page)).toHaveAttribute('href', `${ASK}nba-assists-leaders-this-season`)
})

const ROTATIONKIT = 'https://rotationkit.vercel.app/'
const rotations = (page: Page) => page.getByTestId('site-rotations')
const actions = (page: Page) => page.getByRole('region', { name: 'Your question' }).locator(':is(a, button):not([data-testid="bio"] *, [data-testid="sites"] *)')

test('Hoop Rotations (SM-7): first in Other sites, the same player or team on rotationkit', async ({ page }) => {
  // Not among the action buttons any more, and no button with an empty box.
  await expect(actions(page)).toHaveText(['Ask StatMuse ↗', 'Copy question', 'Copy link', 'Put on whiteboard', 'Clear all'])
  await expect(page.getByTestId('rotations')).toHaveCount(0)
  await expect(rotations(page)).toHaveCount(0)

  // Player mode: the typed name counts; filters are not carried over.
  await playerBox(page).fill("De'Aaron Fox")
  await chip(page, 'Court', 'Home').click()
  const sites = page.getByRole('group', { name: 'Other sites', exact: true })
  await expect(sites.getByRole('link').first()).toHaveText('Hoop Rotations↗')
  await expect(rotations(page)).toHaveAttribute('href', `${ROTATIONKIT}#/player?name=De'Aaron%20Fox`)
  await expect(rotations(page)).toHaveAttribute('target', '_blank')
  await expect(rotations(page)).toHaveAttribute('title', "When he plays\nOpens De'Aaron Fox's rotations on Hoop Rotations: who was on the court, minute by minute.")
  await expect(actions(page)).toHaveText(['Ask StatMuse ↗', 'Copy question', 'Copy link', 'Put on whiteboard', 'Clear all'])
  // The name is orange, like the player's name in the question; ESPN's is not.
  const color = (testId: string) => page.getByTestId(testId).locator('span').first().evaluate((el) => getComputedStyle(el).color)
  const accent = await page.getByTestId('question').locator('b').first().evaluate((el) => getComputedStyle(el).color)
  expect(await color('site-rotations')).toBe(accent)
  expect(await color('site-espn')).not.toBe(accent)

  // Game by game: the same link.
  await chip(page, 'How', 'Game by game').click()
  await expect(rotations(page)).toHaveAttribute('href', `${ROTATIONKIT}#/player?name=De'Aaron%20Fox`)

  // Team leaders: no button until a team is picked, then the team's tricode.
  await place(page, 'Team leaders').click()
  await expect(rotations(page)).toHaveCount(0)
  await teamBox(page).fill('orlando')
  await teamBox(page).press('Enter')
  await expect(rotations(page)).toHaveText('Hoop Rotations↗')
  await expect(rotations(page)).toHaveAttribute('href', `${ROTATIONKIT}#/team/ORL`)

  // League: hidden again.
  await teamBox(page).fill('nba')
  await teamBox(page).press('Enter')
  await expect(teamBox(page)).toHaveValue('League (NBA)')
  // No Hoop Rotations for the league: Hoops Junkie's day of games leads (SM-28).
  await expect(sites.getByRole('link').first()).toHaveText(/^Hoops Junkie/)
  await expect(rotations(page)).toHaveCount(0)
})

test('rotationkit opens the player page for a current player (live site only)', { tag: '@live' }, async ({ browser }) => {
  // Hits the real rotationkit, so only after a deploy (npm run e2e:prod).
  test.skip(!process.env.BASE_URL, 'checks the external site; runs in e2e:prod')
  const page = await browser.newPage()
  await page.goto(`${ROTATIONKIT}#/player?name=${encodeURIComponent('Anfernee Simons')}`)
  // rotationkit resolves the name to his team/player-id page (a path since
  // late 2026, "#/player/..." before: either form is fine).
  await expect(page).toHaveURL(/\/player\/[A-Z]{3}\/\d+$/, { timeout: 30_000 })
  await expect(page.getByText('Anfernee Simons').first()).toBeVisible()
  await expect(page.getByText(/No rotation data/)).toHaveCount(0)
  await page.close()
})

test('back-to-back preset: one click adds "on the second night of a back to back"', async ({ page }) => {
  await playerBox(page).fill('Jayson Tatum')
  await chip(page, 'Stat', 'Points').click()
  await chip(page, 'Result', 'Wins').click()
  const b2b = chip(page, 'Back-to-back', '2nd night')
  await b2b.click()
  await expect(b2b).toHaveAttribute('aria-pressed', 'true')
  await expect(question(page)).toHaveText('Jayson Tatum points on the second night of a back to back in wins')
  await expect(askLink(page)).toHaveAttribute('href', `${ASK}jayson-tatum-points-on-the-second-night-of-a-back-to-back-in-wins`)
  // The row's ✕ takes it off again.
  await resetButton(page, 'Back-to-back').click()
  await expect(question(page)).toHaveText('Jayson Tatum points in wins')
  await expect(chip(page, 'Back-to-back', 'Any')).toHaveAttribute('aria-pressed', 'true')

  // Leaders and the game log take it too.
  await b2b.click()
  await chip(page, 'How', 'Game by game').click()
  await expect(question(page)).toHaveText('Jayson Tatum points game log on the second night of a back to back in wins')
  await place(page, 'Team leaders').click()
  await teamBox(page).fill('lakers')
  await teamBox(page).press('Enter')
  await expect(question(page)).toHaveText('Lakers points leaders on the second night of a back to back in wins')
})

test('StatMuse answers the back-to-back question (live site only)', { tag: '@live' }, async ({ page, browser }) => {
  // Hits the real StatMuse, so only after a deploy (npm run e2e:prod).
  test.skip(!process.env.BASE_URL, 'checks the external site; runs in e2e:prod')
  await playerBox(page).fill('LeBron James')
  await chip(page, 'Back-to-back', '2nd night').click()
  await chip(page, 'Period', 'Last season').click()
  const url = (await askLink(page).getAttribute('href'))!
  expect(url).toBe(`${ASK}lebron-james-stats-on-the-second-night-of-a-back-to-back-last-season`)
  // A fresh page, without the StatMuse stub of the test's own context.
  const live = await browser.newPage()
  await live.goto(url)
  // StatMuse's sentence names the filter it applied: no rest (0 days).
  await expect(live.locator('main')).toContainText(/LeBron James .*(on no rest|0 days of rest)/, { timeout: 30_000 })
  await live.close()
})

test('game by game view: "game log", with every option averages has', async ({ page }) => {
  await playerBox(page).fill('LeBron James')
  await chip(page, 'Stat', 'Points').click()
  await chip(page, 'Court', 'Home').click()
  await chip(page, 'Result', 'Wins').click()
  await chip(page, 'Period', 'Last 5').click()

  // The same rows and chips in both views.
  const statChips = await group(page, 'Stat').getByRole('button').allTextContents()
  const periodChips = await group(page, 'Period').getByRole('button').allTextContents()
  await chip(page, 'How', 'Game by game').click()
  await expect(group(page, 'Stat').getByRole('button')).toHaveText(statChips)
  await expect(group(page, 'Period').getByRole('button')).toHaveText(periodChips)
  await expect(group(page, 'Court')).toHaveCount(1)
  await expect(page.getByRole('combobox', { name: 'Vs player' })).toHaveCount(1)
  await expect(page.getByRole('combobox', { name: 'Without' })).toHaveCount(1)

  await expect(question(page)).toHaveText('LeBron James points game log at home in wins last 5 games')
  await expect(askLink(page)).toHaveAttribute('href', `${ASK}lebron-james-points-game-log-at-home-in-wins-last-5-games`)

  // "All stats" is a plain game log.
  await resetButton(page, 'Stat').click()
  await resetButton(page, 'Court').click()
  await expect(question(page)).toHaveText('LeBron James game log in wins last 5 games')

  await resetButton(page, 'Result').click()
  await chip(page, 'Quarter', 'Q4').click()
  await chip(page, 'Period', 'Career').click()
  await expect(question(page)).toHaveText('LeBron James game log in the 4th quarter career')

  expect(await ask(page)).toBe(`${ASK}lebron-james-game-log-in-the-4th-quarter-career`)
  await expect(recent(page).getByRole('link')).toHaveText(['LeBron James game log in the 4th quarter career'])

  // Back to averages: the same filters, as an average.
  await chip(page, 'How', 'Averages').click()
  await expect(question(page)).toHaveText('LeBron James stats in the 4th quarter career')

  // The view switch is hidden in leaders mode.
  await place(page, 'Team leaders').click()
  await expect(group(page, 'How')).toHaveCount(0)
})

test('empty player box: recent players and recent searches', async ({ page }) => {
  await seedRecent(page, SEEDED)
  const player = playerBox(page)
  const players = playerList(page).getByRole('group', { name: 'Recent players' }).getByRole('option')
  const searches = playerList(page).getByRole('group', { name: 'Recent searches' }).getByRole('option')

  // Focused and empty: two groups, built from player-mode searches only.
  await player.click()
  await expect(players).toHaveText(['Stephen Curry', 'Nikola Jokic'])
  await expect(searches).toHaveText([
    'Stephen Curry three pointers made at home in wins last 5 games',
    'Stephen Curry points career',
    'Nikola Jokic game log last 5 games',
  ])

  // Picking a recent player fills only the player; the filters stay.
  await player.press('Escape')
  await chip(page, 'Stat', 'Rebounds').click()
  await chip(page, 'Quarter', 'Q1').click()
  await player.click()
  await players.nth(1).click()
  await expect(player).toHaveValue('Nikola Jokic')
  await expect(question(page)).toHaveText('Nikola Jokic rebounds in the 1st quarter')

  // One letter typed: the normal suggestion list, no groups.
  await player.fill('s')
  await expect(playerList(page).getByTestId('suggestion-group')).toHaveCount(0)
  await expect(playerList(page).getByRole('option')).toHaveCount(8)
  await player.fill('stephen c')
  await expect(playerList(page).getByRole('option').first()).toHaveText('Stephen Curry')

  // Emptying the box brings the groups back; picking a search loads all of it.
  await player.fill('')
  await expect(players).toHaveCount(2)
  await searches.first().click()
  await expect(player).toHaveValue('Stephen Curry')
  await expect(question(page)).toHaveText('Stephen Curry three pointers made at home in wins last 5 games')
  await expect(chip(page, 'Quarter', 'Full game')).toHaveAttribute('aria-pressed', 'true')
  await expect(chip(page, 'Court', 'Home')).toHaveAttribute('aria-pressed', 'true')

  // Arrow keys + Enter work in the recent state too: 2 players, then searches.
  await player.fill('')
  await player.press('ArrowDown')
  await expect(players.first()).toHaveAttribute('aria-selected', 'true')
  await player.press('ArrowDown')
  await player.press('ArrowDown')
  await player.press('ArrowDown')
  await expect(searches.nth(1)).toHaveAttribute('aria-selected', 'true')
  await player.press('Enter')
  await expect(question(page)).toHaveText('Stephen Curry points career')

  // A recent game log search switches the view as well.
  await player.fill('')
  await searches.nth(2).click()
  await expect(chip(page, 'How', 'Game by game')).toHaveAttribute('aria-pressed', 'true')
  await expect(question(page)).toHaveText('Nikola Jokic game log last 5 games')
})

test('empty team box: recent teams and recent leaders searches', async ({ page }) => {
  await seedRecent(page, SEEDED)
  await place(page, 'Team leaders').click()
  await chip(page, 'Stat', 'Blocks').click()
  const team = teamBox(page)
  const teams = teamList(page).getByRole('group', { name: 'Recent teams' }).getByRole('option')
  const searches = teamList(page).getByRole('group', { name: 'Recent searches' }).getByRole('option')

  await team.click()
  await expect(teams).toHaveText(['Lakers'])
  await expect(searches).toHaveText(['Lakers assists leaders this season'])
  // The full list is still there, under the recents.
  await expect(teamList(page).getByRole('group', { name: 'All teams' }).getByRole('option')).toHaveCount(31)

  // A recent team fills only the team.
  await teams.first().click()
  await expect(team).toHaveValue('Lakers')
  await expect(question(page)).toHaveText('Lakers blocks leaders')

  // Typing narrows the teams as usual; an empty box shows the recents again.
  await team.fill('cel')
  await expect(teamList(page).getByRole('option')).toHaveText(['Celtics'])
  await team.fill('')
  await team.blur()
  await expect(question(page)).toHaveText('Pick a team blocks leaders')
  await team.click()
  // Keyboard: first arrow lands on the recent team, the next on the search.
  await team.press('ArrowDown')
  await expect(teams.first()).toHaveAttribute('aria-selected', 'true')
  await team.press('ArrowDown')
  await team.press('Enter')
  await expect(question(page)).toHaveText('Lakers assists leaders this season')
})

test('empty boxes list pinned searches first, and their players and teams', async ({ page }) => {
  // Everything pinned, nothing in Recent: the box used to show nothing.
  await page.evaluate((list) => localStorage.setItem('smb.pinned', JSON.stringify(list)), SEEDED)
  await page.goto('/')
  const player = playerBox(page)
  const pinned = playerList(page).getByRole('group', { name: 'Pinned searches' }).getByRole('option')

  await player.click()
  await expect(pinned).toHaveText([
    'Stephen Curry three pointers made at home in wins last 5 games',
    'Stephen Curry points career',
    'Nikola Jokic game log last 5 games',
  ])
  await expect(playerList(page).getByRole('group', { name: 'Recent players' }).getByRole('option')).toHaveText([
    'Stephen Curry',
    'Nikola Jokic',
  ])
  await expect(playerList(page).getByRole('group', { name: 'Recent searches' })).toHaveCount(0)
  // Pinned comes first for the arrow keys too, and picking one loads it all.
  await player.press('ArrowDown')
  await expect(pinned.first()).toHaveAttribute('aria-selected', 'true')
  await player.press('Enter')
  await expect(question(page)).toHaveText('Stephen Curry three pointers made at home in wins last 5 games')

  await place(page, 'Team leaders').click()
  const team = teamBox(page)
  await team.click()
  await expect(teamList(page).getByRole('group', { name: 'Pinned searches' }).getByRole('option')).toHaveText([
    'Lakers assists leaders this season',
  ])
  await expect(teamList(page).getByRole('group', { name: 'Recent teams' }).getByRole('option')).toHaveText(['Lakers'])
})

test('Clear all and the per-row ✕', async ({ page }) => {
  await playerBox(page).fill('LeBron James')
  await chip(page, 'How', 'Averages').click()
  await chip(page, 'Stat', 'Points').click()
  await chip(page, 'Quarter', 'Q4').click()
  await chip(page, 'Court', 'Home').click()
  await chip(page, 'Result', 'Losses').click()
  await page.getByRole('combobox', { name: 'Opponent' }).fill('heat')
  await page.getByRole('combobox', { name: 'Opponent' }).press('Enter')
  await chip(page, 'Period', 'Career').click()
  await page.getByRole('spinbutton', { name: 'Last N games' }).fill('7')
  await expect(question(page)).toHaveText('LeBron James points in the 4th quarter at home vs Heat in losses last 7 games')

  // A ✕ only on rows that are off their default.
  for (const row of ['Stat', 'Quarter', 'Court', 'Result', 'Opponent', 'Period']) await expect(resetButton(page, row)).toBeVisible()
  await expect(resetButton(page, 'Vs player')).toHaveCount(0)
  await expect(resetButton(page, 'Without')).toHaveCount(0)

  // Each ✕ resets just its row.
  await resetButton(page, 'Court').click()
  await expect(question(page)).toHaveText('LeBron James points in the 4th quarter vs Heat in losses last 7 games')
  await expect(resetButton(page, 'Court')).toHaveCount(0)
  await resetButton(page, 'Opponent').click()
  await expect(page.getByRole('combobox', { name: 'Opponent' })).toHaveValue('')
  // The Period ✕ also clears "last N".
  await resetButton(page, 'Period').click()
  await expect(page.getByRole('spinbutton', { name: 'Last N games' })).toHaveValue('')
  await expect(chip(page, 'Period', 'Any')).toHaveAttribute('aria-pressed', 'true')
  await resetButton(page, 'Stat').click()
  await expect(question(page)).toHaveText('LeBron James stats in the 4th quarter in losses')

  // Clear all keeps mode and view, resets the rest, and focuses the first box.
  await chip(page, 'How', 'Game by game').click()
  await page.getByRole('button', { name: 'Clear all' }).click()
  await expect(question(page)).toHaveText('Pick a player game log')
  await expect(chip(page, 'How', 'Game by game')).toHaveAttribute('aria-pressed', 'true')
  await expect(playerBox(page)).toBeFocused()
  await expect(page.getByRole('button', { name: /^Reset / })).toHaveCount(0)

  await place(page, 'Team leaders').click()
  await teamBox(page).fill('lakers')
  await teamBox(page).press('Enter')
  await chip(page, 'Result', 'Wins').click()
  await page.getByRole('button', { name: 'Clear all' }).click()
  await expect(place(page, 'Team leaders')).toHaveAttribute('aria-current', 'page')
  await expect(question(page)).toHaveText('Pick a team points leaders')
  await expect(teamBox(page)).toBeFocused()
})

test('pinned favorites: pin survives a reload, unpin returns it to Recent', async ({ page }) => {
  await seedRecent(page, SEEDED)
  const first = SEEDED[0]!.question
  await expect(pinned(page)).toHaveCount(0)

  await recent(page).getByRole('button', { name: `Pin “${first}”` }).click()
  await expect(pinned(page).getByRole('link')).toHaveText([first])
  await expect(recent(page).getByRole('link')).toHaveCount(3)
  await expect(recent(page).getByRole('link', { name: first })).toHaveCount(0)

  // Saved in localStorage.
  await page.goto('/')
  await expect(pinned(page).getByRole('link')).toHaveText([first])
  await expect(pinned(page).getByRole('link')).toHaveAttribute('href', `${ASK}stephen-curry-three-pointers-made-at-home-in-wins-last-5-games`)

  // Pinned rows do not count toward the 12 recents, and do not expire.
  for (let i = 0; i < 13; i++) {
    await page.getByRole('button', { name: 'Clear all' }).click()
    await playerBox(page).fill(`Player ${i}`)
    await ask(page)
  }
  await expect(recent(page).getByRole('link')).toHaveCount(12)
  await expect(pinned(page).getByRole('link')).toHaveText([first])

  // Edit works from Pinned too.
  await pinned(page).getByRole('button', { name: 'Edit' }).click()
  await expect(question(page)).toHaveText(first)

  // Unstar: back to the top of Recent, and the Pinned group goes away.
  await pinned(page).getByRole('button', { name: `Unpin “${first}”` }).click()
  await expect(pinned(page)).toHaveCount(0)
  await expect(recent(page).getByRole('link').first()).toHaveText(first)
  await page.goto('/')
  await expect(pinned(page)).toHaveCount(0)
})

test('Ctrl+Enter anywhere presses Ask and saves to Recent', async ({ page }) => {
  // Without a player it does what clicking Ask does: nothing is sent.
  await page.keyboard.press('Control+Enter')
  await expect(playerBox(page)).toBeFocused()
  await expect(recent(page).getByRole('link')).toHaveCount(0)

  await playerBox(page).fill('Victor Wembanyama')
  await chip(page, 'Stat', 'Blocks').click()
  // Focus is on a chip, not in a text box.
  let popupPromise = page.waitForEvent('popup')
  await page.keyboard.press('Control+Enter')
  let popup = await popupPromise
  expect(popup.url()).toBe(`${ASK}victor-wembanyama-blocks`)
  await popup.close()
  await expect(recent(page).getByRole('link')).toHaveText(['Victor Wembanyama blocks'])

  // From inside a text box (Cmd+Enter, as on a Mac): sent once, not twice.
  const popups: Page[] = []
  page.on('popup', (p) => popups.push(p))
  await page.getByRole('combobox', { name: 'Vs player' }).fill('Chet Holmgren')
  popupPromise = page.waitForEvent('popup')
  await page.keyboard.press('Meta+Enter')
  popup = await popupPromise
  expect(popup.url()).toBe(`${ASK}victor-wembanyama-blocks-vs-chet-holmgren`)
  await expect(recent(page).getByRole('link')).toHaveText(['Victor Wembanyama blocks vs Chet Holmgren', 'Victor Wembanyama blocks'])
  expect(popups).toHaveLength(1)
})

test('warns when Vs player and Without are stacked with 4+ filters', async ({ page }) => {
  const warning = page.getByTestId('filter-warning')
  await playerBox(page).fill('Draymond Green')
  await page.getByRole('combobox', { name: 'Vs player' }).fill('LeBron James')
  await page.getByRole('combobox', { name: 'Without' }).fill('Stephen Curry')
  await page.getByRole('combobox', { name: 'Opponent' }).fill('lakers')
  await page.getByRole('combobox', { name: 'Opponent' }).press('Enter')
  // Three filters: no note yet.
  await expect(warning).toHaveCount(0)

  // The known failing case: team + vs player + without + wins.
  await chip(page, 'Result', 'Wins').click()
  await expect(warning).toHaveText('StatMuse may not understand this many filters.')
  // It does not block sending.
  await expect(askLink(page)).toHaveAttribute('aria-disabled', 'false')

  await resetButton(page, 'Without').click()
  await expect(warning).toHaveCount(0)
})

test('copy link puts the exact URL on the clipboard', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await playerBox(page).fill('LeBron James')
  await chip(page, 'Period', 'Last 10').click()
  await page.getByRole('button', { name: 'Copy link' }).click()
  await expect(page.getByRole('status')).toHaveText('Link copied')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`${ASK}lebron-james-stats-last-10-games`)
})

test('Recent entries saved by v0.6 (no mode, team or view) still load', async ({ page }) => {
  await seedRecent(page, [
    {
      question: 'LeBron James stats last 10 games',
      query: { player: 'LeBron James', stat: 'stats', quarter: '', court: '', opponent: '', vsPlayer: '', without: '', period: 'last 10 games', lastN: '', result: '' },
    },
  ])
  await expect(recent(page).getByRole('link')).toHaveText(['LeBron James stats last 10 games'])
  await recent(page).getByRole('button', { name: 'Edit' }).click()
  await expect(question(page)).toHaveText('LeBron James stats last 10 games')
  await expect(place(page, 'Player')).toHaveAttribute('aria-current', 'page')
  await expect(chip(page, 'How', 'Averages')).toHaveAttribute('aria-pressed', 'true')
  await playerBox(page).fill('')
  await expect(playerList(page).getByRole('group', { name: 'Recent players' }).getByRole('option')).toHaveText(['LeBron James'])
})

/** Fills in the busiest state: a long question, the warning, every ✕ showing. */
async function fillEverything(page: Page) {
  await playerBox(page).fill('Shai Gilgeous-Alexander')
  await chip(page, 'Stat', '3PA').click()
  await chip(page, 'Quarter', 'Q4').click()
  await chip(page, 'Court', 'Away').click()
  await chip(page, 'Result', 'Losses').click()
  await page.getByRole('combobox', { name: 'Opponent' }).fill('trail')
  await page.getByRole('combobox', { name: 'Opponent' }).press('Enter')
  await page.getByRole('combobox', { name: 'Vs player' }).fill('Victor Wembanyama')
  await page.getByRole('combobox', { name: 'With', exact: true }).fill('Chet Holmgren')
  await page.getByRole('combobox', { name: 'Without' }).fill('Jalen Williams')
  await chip(page, 'Period', 'Last 20').click()
  await page.getByRole('combobox', { name: 'Without' }).blur()
  await expect(page.getByTestId('filter-warning')).toBeVisible()
}

/**
 * Nothing overlaps, no horizontal scrollbar, and no button text is clipped.
 * "Overlap" is checked between every pair of visible buttons, links and text
 * boxes (the ▾ inside a team box is meant to sit on it, so it is skipped).
 */
async function expectCleanLayout(page: Page) {
  const problems = await page.evaluate(() => {
    const found: string[] = []
    const doc = document.documentElement
    for (const box of [doc, ...document.querySelectorAll('main, aside, aside ul, #root > div > div')]) {
      if (box.scrollWidth > box.clientWidth) found.push(`horizontal scroll in ${box.tagName}: ${box.scrollWidth} > ${box.clientWidth}`)
    }
    const name = (el: Element) => el.getAttribute('aria-label') || el.textContent?.trim() || el.id || el.tagName
    // Only what is on screen: a control scrolled out of its column is cut off there, not overlapping.
    const onScreen = (el: Element) => {
      const r = el.getBoundingClientRect()
      const scroller = el.closest('main, aside ul')?.getBoundingClientRect()
      return !scroller || (r.bottom > scroller.top + 1 && r.top < scroller.bottom - 1)
    }
    const controls = [...document.querySelectorAll('button, a, input')].filter((el) => {
      const box = el.getBoundingClientRect()
      return box.width > 0 && box.height > 0 && !/^Show /.test(el.getAttribute('aria-label') ?? '') && onScreen(el)
    })
    for (const el of controls) {
      if (el.tagName !== 'INPUT' && (el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight)) {
        found.push(`clipped text: ${name(el)}`)
      }
      const box = el.getBoundingClientRect()
      if (box.left < 0 || box.right > doc.clientWidth) found.push(`outside the window: ${name(el)}`)
    }
    // The part of a control that shows: its column cuts off what is scrolled
    // out of it (a button half under the header is not on top of the header).
    const shown = (el: Element) => {
      const r = el.getBoundingClientRect()
      const scroller = el.closest('main, aside ul')?.getBoundingClientRect()
      if (!scroller) return r
      return { left: r.left, right: r.right, top: Math.max(r.top, scroller.top), bottom: Math.min(r.bottom, scroller.bottom) }
    }
    for (let i = 0; i < controls.length; i++) {
      for (let j = i + 1; j < controls.length; j++) {
        const a = shown(controls[i]!)
        const b = shown(controls[j]!)
        // More than a pixel in common in both directions.
        const acrossBy = Math.min(a.right, b.right) - Math.max(a.left, b.left)
        const downBy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
        if (acrossBy > 1 && downBy > 1) found.push(`overlap: ${name(controls[i]!)} / ${name(controls[j]!)}`)
      }
    }
    return found
  })
  expect(problems).toEqual([])
}

/** How many lines the buttons of a chip group take. */
const chipLines = (page: Page, name: string) =>
  group(page, name).evaluate(
    (el) => new Set([...el.querySelectorAll('button')].map((b) => Math.round(b.getBoundingClientRect().top))).size,
  )

/** An element's box and its text size in px. */
async function measure(locator: Locator) {
  const box = (await locator.boundingBox())!
  const fontSize = await locator.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))
  return { ...box, fontSize }
}

test.describe('layout at 1920x1080', () => {
  test.use({ viewport: { width: 1920, height: 1080 } })

  test('uses the full width: builder from the left edge, Recent as a 380px column', async ({ page }) => {
    const builder = (await page.getByRole('region', { name: 'Your question' }).boundingBox())!
    const side = (await page.getByRole('complementary').boundingBox())!
    expect(builder.x).toBe(24)
    expect(side.width).toBe(380)
    expect(side.x + side.width).toBe(1920 - 24)
    // The builder takes all the space up to the Recent column.
    expect(side.x - (builder.x + builder.width)).toBeLessThanOrEqual(32)
  })

  test('every chip group fits on one line, and everything fits the screen', async ({ page }) => {
    await page.evaluate(() => document.fonts.ready)
    await seedRecent(page, SEEDED)
    await fillEverything(page)
    for (const name of ['How', 'Stat', 'Quarter', 'Court', 'Result', 'Period']) {
      expect(await chipLines(page, name), name).toBe(1)
    }
    await expectCleanLayout(page)
    // All filter rows are on screen without scrolling.
    const last = (await page.getByTestId('filter-row').last().boundingBox())!
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
    expect(last.y + last.height).toBeLessThanOrEqual(1080)

    await place(page, 'Team leaders').click()
    for (const name of ['Stat', 'Quarter', 'Court', 'Result', 'Period']) expect(await chipLines(page, name), name).toBe(1)
    await expectCleanLayout(page)
  })

  test('the action buttons fit on one line; the longest swap takes a second one', async ({ page }) => {
    await page.evaluate(() => document.fonts.ready)
    await seedRecent(page, SEEDED)
    // A Vs player shows Swap.
    await playerBox(page).fill('Giannis Antetokounmpo')
    await page.getByRole('combobox', { name: 'Vs player' }).fill('Shai Gilgeous-Alexander')
    await page.getByRole('combobox', { name: 'Vs player' }).blur()
    await expect(page.getByTestId('swap-vs')).toHaveText('⇄ Shai Gilgeous-Alexander vs Giannis Antetokounmpo')
    // The buttons; the background line (SM-4) takes the room left, or its own line.
    const buttons = page.getByRole('region', { name: 'Your question' }).locator(':is(a, button):not([data-testid="bio"] *, [data-testid="sites"] *)')
    const tops = new Set<number>()
    for (const box of await buttons.all()) tops.add(Math.round((await box.boundingBox())!.y))
    // SM-51: the player's card takes the right side, so two long names go under the buttons.
    expect(tops.size).toBe(2)
    await expectCleanLayout(page)
    await page.getByRole('combobox', { name: 'Vs player' }).fill('')
    await expect(page.getByTestId('swap-vs')).toHaveCount(0)
    expect(await buttons.evaluateAll((els) => new Set(els.map((el) => Math.round(el.getBoundingClientRect().top))).size)).toBe(1)
  })

  test('click targets are big', async ({ page }) => {
    await seedRecent(page, SEEDED)
    await recent(page).getByRole('button', { name: /^Pin / }).first().click()

    // Chips and segmented toggles: 48px tall, 17px text.
    for (const name of ['Stat', 'Quarter', 'Court', 'Result', 'Period', 'How']) {
      for (const button of await group(page, name).getByRole('button').all()) {
        const { height, fontSize } = await measure(button)
        expect(height, name).toBeGreaterThanOrEqual(48)
        expect(fontSize, name).toBe(17)
      }
    }
    // Chips: 20px padding each side, 10px apart.
    const first = await measure(chip(page, 'Stat', 'All stats'))
    const second = await measure(chip(page, 'Stat', 'Points'))
    expect(second.x - (first.x + first.width)).toBeCloseTo(10, 0)
    expect(await chip(page, 'Stat', 'Points').evaluate((el) => getComputedStyle(el).paddingLeft)).toBe('20px')

    // Action buttons: 52px tall, 17px text; Ask is the widest.
    const actions = [askLink(page), ...['Copy question', 'Copy link', 'Clear all', 'Put on whiteboard'].map((name) => page.getByRole('button', { name }))]
    const sizes = await Promise.all(actions.map(measure))
    for (const { height, fontSize } of sizes) {
      expect(height).toBeGreaterThanOrEqual(52)
      expect(fontSize).toBe(17)
    }
    expect(sizes[0]!.width).toBeGreaterThan(Math.max(...sizes.slice(1).map((s) => s.width)))

    // Text boxes: 52px tall, 18px text.
    const boxes = [
      playerBox(page),
      page.getByRole('combobox', { name: 'Opponent' }),
      page.getByRole('combobox', { name: 'Vs player' }),
      page.getByRole('combobox', { name: 'With', exact: true }),
      page.getByRole('combobox', { name: 'Without' }),
      page.getByRole('spinbutton', { name: 'Last N games' }),
    ]
    for (const input of boxes) {
      const { height, fontSize } = await measure(input)
      expect(height).toBeGreaterThanOrEqual(52)
      expect(fontSize).toBe(18)
    }

    // Row labels: 14px, centered on the first line of their row.
    const rows: [string, Locator][] = [
      ['Stat', chip(page, 'Stat', 'All stats')],
      ['Quarter', chip(page, 'Quarter', 'Full game')],
      ['Result', chip(page, 'Result', 'Any')],
      ['Period', chip(page, 'Period', 'Any')],
      ['Player', playerBox(page)],
      ['Opponent', page.getByRole('combobox', { name: 'Opponent' })],
      ['With', page.getByRole('combobox', { name: 'With', exact: true })],
      ['Without', page.getByRole('combobox', { name: 'Without' })],
    ]
    for (const [label, control] of rows) {
      const text = await measure(page.locator('form').locator('label, div').filter({ hasText: new RegExp(`^${label}$`) }).last())
      const target = (await control.boundingBox())!
      expect(text.fontSize, label).toBe(14)
      expect(Math.abs(text.y + text.height / 2 - (target.y + target.height / 2)), label).toBeLessThanOrEqual(1)
    }

    // Recent and Pinned rows: 17px text, 52px rows, 44x44 controls with a gap.
    for (const list of [recent(page), pinned(page)]) {
      const row = list.getByRole('listitem').first()
      expect((await measure(row)).height).toBeGreaterThanOrEqual(52)
      expect((await measure(row.getByRole('link'))).fontSize).toBe(17)
      const buttons = await Promise.all((await row.getByRole('button').all()).map(measure))
      expect(buttons.length).toBeGreaterThanOrEqual(2)
      for (const { width, height } of buttons) {
        expect(width).toBeGreaterThanOrEqual(44)
        expect(height).toBeGreaterThanOrEqual(44)
      }
      for (let i = 1; i < buttons.length; i++) {
        const gap = buttons[i]!.x - (buttons[i - 1]!.x + buttons[i - 1]!.width)
        expect(gap).toBeGreaterThanOrEqual(8)
      }
    }
  })
})

test.describe('layout at 1366x768', () => {
  test.use({ viewport: { width: 1366, height: 768 } })

  test('a dropdown near the bottom floats over the page, fully on screen', async ({ page }) => {
    const builder = page.getByRole('main')
    const heightBefore = await builder.evaluate((el) => el.scrollHeight)
    const box = page.getByRole('combobox', { name: 'Opponent' })
    const list = page.getByRole('listbox', { name: 'Teams', exact: true })
    // Scroll the builder so the Opponent box sits low in the window.
    await builder.evaluate((el) => el.scrollTo(0, 0))
    await page.getByRole('button', { name: 'Show all teams' }).click()
    await expect(list).toBeVisible()

    // The open list adds nothing to the builder column's scroll height.
    expect(await builder.evaluate((el) => el.scrollHeight)).toBe(heightBefore)
    // It is wholly inside the window and does not cover its own box.
    const listBox = (await list.boundingBox())!
    const inputBox = (await box.boundingBox())!
    expect(listBox.y).toBeGreaterThanOrEqual(0)
    expect(listBox.y + listBox.height).toBeLessThanOrEqual(768)
    expect(listBox.y >= inputBox.y + inputBox.height || listBox.y + listBox.height <= inputBox.y).toBe(true)
    expect(Math.round(listBox.x)).toBe(Math.round(inputBox.x))

    // Scrolling the column moves the list with its box.
    await builder.evaluate((el) => el.scrollBy(0, 60))
    const moved = (await box.boundingBox())!
    if (moved.y !== inputBox.y) {
      await expect.poll(async () => Math.round((await list.boundingBox())!.y - listBox.y)).toBe(Math.round(moved.y - inputBox.y))
    }
    // Still a working list: a pick lands.
    await list.getByRole('option', { name: 'Jazz' }).click()
    await expect(picked(page, 'Opponent')).toHaveText(['Jazz'])
  })

  test('two columns, nothing overlapping, clipped or scrolling sideways', async ({ page }) => {
    await page.evaluate(() => document.fonts.ready)
    await seedRecent(page, SEEDED)
    await expectCleanLayout(page)

    const builder = (await page.getByRole('region', { name: 'Your question' }).boundingBox())!
    const side = (await page.getByRole('complementary').boundingBox())!
    expect(builder.x).toBe(24)
    expect(side.width).toBe(380)
    expect(side.x).toBeGreaterThan(builder.x + builder.width)

    await fillEverything(page)
    await expectCleanLayout(page)
    await place(page, 'Team leaders').click()
    await expectCleanLayout(page)
    await place(page, 'Player').click()
    await chip(page, 'How', 'Game by game').click()
    await expectCleanLayout(page)
  })
})

/** Twelve recents and six pins with long questions: more than a column can show. */
async function seedLongLists(page: Page) {
  const entry = (i: number, kind: string): SeedEntry => ({
    question: `Shai Gilgeous-Alexander points in the 4th quarter on the road in wins last ${i + 1} games ${kind}`,
    query: { mode: 'player', view: 'averages', player: `Player ${kind} ${i}`, stat: 'points' },
  })
  await page.evaluate(
    ([recentList, pinnedList]) => {
      localStorage.setItem('smb.recent', JSON.stringify(recentList))
      localStorage.setItem('smb.pinned', JSON.stringify(pinnedList))
    },
    [Array.from({ length: 12 }, (_, i) => entry(i, 'recent')), Array.from({ length: 6 }, (_, i) => entry(i, 'pinned'))],
  )
  await page.goto('/')
}

/** The page has no scrollbar in either direction, and has not moved. */
async function expectPageDoesNotScroll(page: Page) {
  const state = await page.evaluate(() => {
    const doc = document.documentElement
    return {
      htmlOverflow: getComputedStyle(doc).overflow,
      bodyOverflow: getComputedStyle(document.body).overflow,
      tallerBy: doc.scrollHeight - window.innerHeight,
      widerBy: doc.scrollWidth - window.innerWidth,
      // A page scrollbar would make the layout narrower than the window.
      scrollbar: window.innerWidth - doc.clientWidth,
      scrolled: [window.scrollX, window.scrollY, doc.scrollTop, document.body.scrollTop],
      appHeight: document.querySelector('#root > div')!.getBoundingClientRect().height - window.innerHeight,
    }
  })
  expect(state).toEqual({
    htmlOverflow: 'hidden',
    bodyOverflow: 'hidden',
    tallerBy: 0,
    widerBy: 0,
    scrollbar: 0,
    scrolled: [0, 0, 0, 0],
    appHeight: 0,
  })
}

for (const viewport of [
  { width: 1920, height: 1080 },
  { width: 1366, height: 768 },
]) {
  test.describe(`no page scroll at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport })

    test('the page never scrolls; the Recent list scrolls under its pinned heading', async ({ page }) => {
      await seedLongLists(page)
      await page.evaluate(() => document.fonts.ready)
      await expectPageDoesNotScroll(page)

      const list = recent(page)
      const heading = page.getByRole('heading', { name: 'Recent' })
      const side = (await page.getByRole('complementary').boundingBox())!
      // The column fills the height under the header, down to the bottom padding.
      expect(side.y + side.height).toBeGreaterThan(viewport.height - 40)
      expect(side.y + side.height).toBeLessThanOrEqual(viewport.height)

      // More rows than fit: the list (and only the list) has a vertical scrollbar.
      const overflow = await list.evaluate((el) => ({
        hidden: el.scrollHeight - el.clientHeight,
        overflowY: getComputedStyle(el).overflowY,
        scrollbarWidth: getComputedStyle(el).scrollbarWidth,
        scrollbarColor: getComputedStyle(el).scrollbarColor,
      }))
      expect(overflow.hidden).toBeGreaterThan(100)
      expect(overflow.overflowY).toBe('auto')
      // Slim, and in the theme's line colour on a clear track.
      expect(overflow.scrollbarWidth).toBe('thin')
      expect(overflow.scrollbarColor).toBe('rgb(45, 49, 59) rgba(0, 0, 0, 0)')

      // The mouse wheel over the list scrolls it; the heading stays put.
      const headingBefore = (await heading.boundingBox())!
      const firstRowBefore = (await list.getByRole('listitem').first().boundingBox())!
      const box = (await list.boundingBox())!
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.mouse.wheel(0, 300)
      await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBeGreaterThan(100)
      expect((await heading.boundingBox())!.y).toBe(headingBefore.y)
      expect((await list.getByRole('listitem').first().boundingBox())!.y).toBeLessThan(firstRowBefore.y - 100)
      // The last row can be reached, and its buttons work.
      await page.mouse.wheel(0, 5000)
      const lastRow = list.getByRole('listitem').last()
      await expect(lastRow).toBeInViewport()
      await lastRow.getByRole('button', { name: 'Edit' }).click()
      await expect(playerBox(page)).toHaveValue('Player recent 11')
      await expectPageDoesNotScroll(page)

      // Pinned keeps its own heading in place and scrolls its own list too.
      const pins = pinned(page)
      expect(await pins.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeGreaterThan(0)
      const pinnedHeading = (await page.getByRole('heading', { name: 'Pinned' }).boundingBox())!
      const pinsBox = (await pins.boundingBox())!
      await page.mouse.move(pinsBox.x + pinsBox.width / 2, pinsBox.y + pinsBox.height / 2)
      await page.mouse.wheel(0, 200)
      await expect.poll(() => pins.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
      expect((await page.getByRole('heading', { name: 'Pinned' }).boundingBox())!.y).toBe(pinnedHeading.y)
      await expectPageDoesNotScroll(page)
    })

    test('a builder that does not fit scrolls inside its own column', async ({ page }) => {
      await seedLongLists(page)
      await fillEverything(page)
      await expectPageDoesNotScroll(page)

      const builder = page.getByRole('main')
      const hidden = await builder.evaluate((el) => el.scrollHeight - el.clientHeight)
      const lastRow = page.getByTestId('filter-row').last()
      if (hidden > 0) {
        // Short screen: the wheel over the builder scrolls it, not the page or Recent.
        const box = (await builder.boundingBox())!
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
        await page.mouse.wheel(0, 2000)
        await expect.poll(() => builder.evaluate((el) => el.scrollTop)).toBeGreaterThan(0)
        expect(await recent(page).evaluate((el) => el.scrollTop)).toBe(0)
      }
      await expect(lastRow).toBeInViewport({ ratio: 1 })
      await expectPageDoesNotScroll(page)

      // Edit from Recent brings the question back into view.
      await recent(page).getByRole('button', { name: 'Edit' }).first().click()
      await expect(question(page)).toBeInViewport({ ratio: 1 })
      await expectPageDoesNotScroll(page)
    })
  })
}

test('phone: the page does not scroll, the single column does', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await seedLongLists(page)
  await expectPageDoesNotScroll(page)
  // Everything, down to the last recent row, can be reached.
  const lastRow = recent(page).getByRole('listitem').last()
  await lastRow.scrollIntoViewIfNeeded()
  await expect(lastRow).toBeInViewport()
  await expectPageDoesNotScroll(page)
})

test('fits a 375px phone screen without sideways scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  const overflow = () =>
    page.evaluate(() =>
      Math.max(
        document.documentElement.scrollWidth - window.innerWidth,
        ...[...document.querySelectorAll('main, aside, #root > div > div')].map((box) => box.scrollWidth - box.clientWidth),
      ),
    )
  await playerBox(page).fill('Shai Gilgeous-Alexander')
  await page.getByRole('combobox', { name: 'Opponent' }).click()
  await page.getByRole('listbox', { name: 'Teams', exact: true }).getByRole('option', { name: 'Trail Blazers' }).click()
  await chip(page, 'Quarter', '2nd half').click()
  await chip(page, 'Court', 'Away').click()
  await chip(page, 'Result', 'Losses').click()
  await page.getByRole('combobox', { name: 'Vs player' }).fill('Victor Wembanyama')
  await page.getByRole('combobox', { name: 'Without' }).fill('Jalen Williams')
  await chip(page, 'Period', 'Last season').click()
  expect(await overflow()).toBeLessThanOrEqual(0)
  await ask(page)
  expect(await overflow()).toBeLessThanOrEqual(0)
  await place(page, 'Team leaders').click()
  expect(await overflow()).toBeLessThanOrEqual(0)
})

test('is dark, even when the system prefers light', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(18, 20, 26)')
  // The light theme is gone: asking for it changes nothing.
  await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'))
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(18, 20, 26)')
})

test('a pressed chip or switch is an orange tint with an accent edge, not white', async ({ page }) => {
  const look = (el: Locator) =>
    el.evaluate((node) => {
      const style = getComputedStyle(node)
      return { background: style.backgroundColor, color: style.color, border: style.borderTopColor, shadow: style.boxShadow }
    })
  const TINT = 'rgb(58, 37, 24)'
  const INK = 'rgb(255, 180, 138)'
  const ACCENT = 'rgb(240, 122, 62)'

  await chip(page, 'Stat', 'Points').click()
  expect(await look(chip(page, 'Stat', 'Points'))).toMatchObject({ background: TINT, color: INK, border: ACCENT })
  // An unpressed chip keeps the plain chip look.
  expect(await look(chip(page, 'Stat', 'Rebounds'))).toMatchObject({ background: 'rgb(36, 40, 51)', color: 'rgb(236, 234, 228)' })
  // "Any" when on: the same edge and text, but no fill.
  expect(await look(chip(page, 'Court', 'Any'))).toMatchObject({ background: 'rgba(0, 0, 0, 0)', color: INK, border: ACCENT })

  const view = await look(chip(page, 'How', 'Averages'))
  expect(view).toMatchObject({ background: TINT, color: INK })
  expect(view.shadow).toContain(ACCENT)
  // The current place in the header: an accent line under it, not a fill.
  expect(await place(page, 'Player').evaluate((el) => getComputedStyle(el).borderBottomColor)).toBe(ACCENT)
})

test('suggests 2026-27 rookies from the synced roster list', async ({ page }) => {
  await expect(page.getByText('Players (2026-27 rosters) or a team for team stats')).toBeVisible()
  await playerBox(page).fill('cooper fl')
  await expect(playerList(page).getByRole('option')).toHaveText(['Cooper Flagg'])
})

test('shows its version in the bottom-right corner and serves /version.json', { tag: '@live' }, async ({ page, request }) => {
  const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string }
  const badge = page.getByTestId('site-version')
  await expect(badge).toHaveText(`v${version}`)
  // Commit and build time are in the tooltip.
  const title = (await badge.getAttribute('title')) ?? ''
  expect(title.startsWith(`Version ${version} · commit `)).toBe(true)
  expect(title).toMatch(/ · commit [0-9a-f]{7}\+?, built /)

  // In the corner of the window, in the page's bottom padding: on top of nothing.
  const box = (await badge.boundingBox())!
  const viewport = page.viewportSize()!
  expect(viewport.width - (box.x + box.width)).toBeLessThan(24)
  expect(viewport.height - (box.y + box.height)).toBeLessThan(24)
  const covered = await badge.evaluate((el) => {
    const r = el.getBoundingClientRect()
    return document
      .elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      .filter((other) => other !== el && !other.contains(el)).length
  })
  expect(covered).toBe(0)

  const response = await request.get('/version.json')
  expect(response.ok()).toBe(true)
  const build = (await response.json()) as { version: string; commit: string; builtAt: string }
  expect(build.version).toBe(version)
  expect(build.commit).toMatch(/^[0-9a-f]{7}\+?$/)
  expect(Number.isNaN(Date.parse(build.builtAt))).toBe(false)
  // The live site must not cache it (vercel.json); the local preview server sets no such header.
  if (process.env.BASE_URL) expect(response.headers()['cache-control']).toContain('no-cache')
})

// ---- Career highs for players and teams ----

test('Career highs asks for the best game ever, for a player or a team', { tag: '@live' }, async ({ page }) => {
  await playerBox(page).fill('LeBron James')
  await chip(page, 'How', 'Career highs').click()
  await expect(chip(page, 'How', 'Career highs')).toHaveAttribute('aria-pressed', 'true')
  await expect(page).toHaveURL(/view=best/)
  // One stat is needed: "All stats" is not offered, Points is picked.
  await expect(chip(page, 'Stat', 'All stats')).toHaveCount(0)
  await expect(chip(page, 'Stat', 'Points')).toHaveAttribute('aria-pressed', 'true')
  await expect(question(page)).toHaveText('LeBron James most points in a game')
  expect(await ask(page)).toBe(`${ASK}lebron-james-most-points-in-a-game`)

  // Filters still work: a season high on the road.
  await chip(page, 'Stat', 'Rebounds').click()
  await chip(page, 'Court', 'Away').click()
  await chip(page, 'Period', 'Last season').click()
  await expect(question(page)).toHaveText('LeBron James most rebounds in a game on the road last season')

  // A team in the Player box: the team's best game.
  await playerBox(page).fill('Lakers')
  await expect(question(page)).toHaveText('Lakers most rebounds in a game on the road last season')

  // Back to Averages: "All stats" is back, the stat chosen stays.
  await chip(page, 'How', 'Averages').click()
  await expect(chip(page, 'Stat', 'All stats')).toBeVisible()
  await expect(question(page)).toHaveText('Lakers rebounds on the road last season')
})

test('Season highs asks for the best game this season or last season', { tag: '@live' }, async ({ page }) => {
  await playerBox(page).fill('Stephen Curry')
  await chip(page, 'How', 'Season highs').click()
  await expect(chip(page, 'How', 'Season highs')).toHaveAttribute('aria-pressed', 'true')
  await expect(page).toHaveURL(/view=season/)
  await expect(question(page)).toHaveText('Stephen Curry most points in a game this season')
  // Only the two seasons, This season picked, no "last N games" box.
  await expect(group(page, 'Period').getByRole('button')).toHaveText(['This season', 'Last season'])
  await expect(chip(page, 'Period', 'This season')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('spinbutton', { name: 'Last N games' })).toHaveCount(0)
  await expect(resetButton(page, 'Period')).toHaveCount(0)

  await chip(page, 'Stat', '3PM').click()
  await chip(page, 'Result', 'Wins').click()
  await chip(page, 'Period', 'Last season').click()
  await expect(question(page)).toHaveText('Stephen Curry most three pointers made in a game in wins last season')
  expect(await ask(page)).toBe(`${ASK}stephen-curry-most-three-pointers-made-in-a-game-in-wins-last-season`)

  // Career highs keeps the stat; the period "Last season" still applies there.
  await chip(page, 'How', 'Career highs').click()
  await expect(question(page)).toHaveText('Stephen Curry most three pointers made in a game in wins last season')
  // A period Season highs can't use falls back to This season.
  await chip(page, 'Period', 'Career').click()
  await chip(page, 'How', 'Season highs').click()
  await expect(question(page)).toHaveText('Stephen Curry most three pointers made in a game in wins this season')
})

test('SM-10: every suggestion list opens under its box, never over it', { tag: '@live' }, async ({ page }) => {
  await expectEveryListUnderItsBox(page, (target) => target.click())
})

// ---- SM-12: Put on whiteboard ----

const whiteboardButton = (page: Page) => page.getByRole('button', { name: 'Put on whiteboard' })
const whiteboardNote = (page: Page) => page.getByTestId('whiteboard-note')

test('SM-12: Put on whiteboard copies the line the gauntlet reads', { tag: '@live' }, async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await playerBox(page).fill('Victor Wembanyama')
  await page.getByRole('combobox', { name: 'Opponent' }).fill('Celtics')
  await page.getByRole('combobox', { name: 'Opponent' }).press('Enter')
  await page.getByRole('spinbutton', { name: 'Last N games' }).fill('2')
  await chip(page, 'Stat', 'Points').click()
  await expect(question(page)).toHaveText('Victor Wembanyama points vs Celtics last 2 games')
  // On once the roster data (with his ESPN id) has loaded.
  await expect(whiteboardButton(page)).toHaveAttribute('aria-disabled', 'false')
  await whiteboardButton(page).click()
  await expect(whiteboardNote(page)).toHaveText('Copied. Paste it on the whiteboard.')
  expect(JSON.parse(await page.evaluate(() => navigator.clipboard.readText()))).toEqual({
    gauntlet: 'stats',
    v: 1,
    espn: '5104157',
    player: 'Victor Wembanyama',
    opp: 'Celtics',
    last: 2,
    stats: ['PTS'],
    statmuse: `${ASK}victor-wembanyama-points-vs-celtics-last-2-games`,
  })
})

test('SM-12: questions the card cannot draw: the button is off and says why', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.evaluate(() => navigator.clipboard.writeText('before'))
  // Nothing picked: off, and pressing it does nothing.
  await expect(whiteboardButton(page)).toHaveAttribute('aria-disabled', 'true')
  // force: Playwright skips aria-disabled buttons; a real click still reaches it.
  await whiteboardButton(page).click({ force: true })
  await expect(whiteboardNote(page)).toBeHidden()

  // A player but Any period (this season): off, and a press says why.
  await playerBox(page).fill('Victor Wembanyama')
  await expect(whiteboardButton(page)).toHaveAttribute('aria-disabled', 'true')
  await expect(whiteboardButton(page)).toHaveAttribute('title', "The whiteboard card can't show this one yet.")
  await whiteboardButton(page).click({ force: true })
  await expect(whiteboardNote(page)).toHaveText("The whiteboard card can't show this one yet.")

  // Last 10: on. A quarter turns it off again.
  await chip(page, 'Period', 'Last 10').click()
  await expect(whiteboardButton(page)).toHaveAttribute('aria-disabled', 'false')
  await chip(page, 'Quarter', 'Q4').click()
  await expect(whiteboardButton(page)).toHaveAttribute('aria-disabled', 'true')

  // Team leaders: off.
  await place(page, 'Team leaders').click()
  await teamBox(page).fill('Spurs')
  await expect(whiteboardButton(page)).toHaveAttribute('aria-disabled', 'true')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('before')
})

// ---- SM-23: several players in With and Without, several teams in Opponent ----

test('SM-23: two players in Without, then the first one removed', async ({ page }) => {
  await playerBox(page).fill('Anthony Davis')
  await chip(page, 'Period', 'This season').click()
  const without = page.getByRole('combobox', { name: 'Without' })
  await without.fill('luka don')
  await without.press('Enter')
  await without.fill('kyrie')
  await without.press('Enter')
  await expect(picked(page, 'Without')).toHaveText(['Luka Doncic', 'Kyrie Irving'])
  await expect(question(page)).toHaveText('Anthony Davis stats without Luka Doncic and Kyrie Irving this season')
  await expect(askLink(page)).toHaveAttribute('href', `${ASK}anthony-davis-stats-without-luka-doncic-and-kyrie-irving-this-season`)
  // The address keeps both, so a reload gives the same screen.
  await page.reload()
  await expect(picked(page, 'Without')).toHaveText(['Luka Doncic', 'Kyrie Irving'])

  await page.getByRole('button', { name: 'Remove Luka Doncic' }).click()
  await expect(question(page)).toHaveText('Anthony Davis stats without Kyrie Irving this season')
})

test('SM-23: the "?" help says what several names mean, with an example', async ({ page }) => {
  for (const [box, words] of [
    ['Opponent', 'against any of them'],
    ['With', 'all of them played'],
    ['Without', 'none of them played'],
  ] as const) {
    await page.getByRole('button', { name: `What ${box} does` }).click()
    await expect(page.getByRole('tooltip')).toContainText(words)
    await expect(page.getByRole('tooltip')).toContainText('Example:')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('tooltip')).toHaveCount(0)
  }
})

test('SM-23: StatMuse answers two players in Without (live site only)', { tag: '@live' }, async ({ page, browser }) => {
  await playerBox(page).fill('Anthony Davis')
  const without = page.getByRole('combobox', { name: 'Without' })
  for (const name of ['Luka Doncic', 'Kyrie Irving']) {
    await without.fill(name)
    await without.press('Enter')
  }
  await chip(page, 'Period', 'This season').click()
  const url = (await askLink(page).getAttribute('href'))!
  expect(url).toBe(`${ASK}anthony-davis-stats-without-luka-doncic-and-kyrie-irving-this-season`)
  // Hits the real StatMuse, so only after a deploy (npm run e2e:prod).
  test.skip(!process.env.BASE_URL, 'checks the external site; runs in e2e:prod')
  const live = await browser.newPage()
  await live.goto(url)
  // StatMuse names both teammates it left out: "... games without Luka Dončić and Kyrie Irving ...".
  await expect(live.locator('main')).toContainText(/games without Luka Don.i. and Kyrie Irving/, { timeout: 30_000 })
  await live.close()
})

// SM-27: the "?" of Opponent used to stick out of the label column and touch
// its box, and the Vs player and Without boxes started at different places.
for (const { width, height, before, live } of [
  { width: 1366, height: 768, before: [106, 48, 164, 52, 52, 168], live: true },
  { width: 1920, height: 1080, before: [48, 48, 48, 52, 52, 52], live: false },
]) {
  test(`SM-27: at ${width} px every box of a column starts on one line, the "?" keeps its gaps`, live ? { tag: '@live' } : {}, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await showEveryRow(page)
    const rows = await fieldBoxes(page)
    expectRowsLinedUp(rows, 'desktop')
    expectHeightsAtMost(rows, before)
  })
}

// ---- SM-30: swap with the With player ----

test.describe('SM-30 at 1366x768', () => {
  test.use({ viewport: { width: 1366, height: 768 } })
  const AVDIJA = '/?player=Deni+Avdija&view=gamelog&with=Ja+Morant&without=Damian+Lillard&period=last+10+games'
  const actionTops = (page: Page) =>
    page
      .getByRole('region', { name: 'Your question' })
      .locator(':is(a, button):not([data-testid="bio"] *, [data-testid="sites"] *, [role="group"] *)')
      .evaluateAll((els) => new Set(els.map((el) => Math.round(el.getBoundingClientRect().top))).size)

  test('one With player: the swap says what you get, keeps every filter, and adds no line to the row', { tag: '@live' }, async ({ page }) => {
    await page.goto(AVDIJA)
    await expect(question(page)).toHaveText('Deni Avdija game log with Ja Morant without Damian Lillard last 10 games')
    const swap = page.getByTestId('swap-with')
    await expect(swap).toHaveText('⇄ Ja Morant with Deni Avdija')
    expect(await page.getByRole('button', { name: 'Clear all' }).evaluate((el) => el.nextElementSibling?.getAttribute('data-testid'))).toBe('swap-with')
    // At 1366 the buttons never fit one line with a swap (Ask to Put on
    // whiteboard take 797 of 872 px; the old "⇄ Swap players" wrapped too):
    // two lines, as before SM-30. From 1920 they are one line.
    expect(await actionTops(page)).toBe(2)

    await swap.click()
    await expect(question(page)).toHaveText('Ja Morant game log with Deni Avdija without Damian Lillard last 10 games')
    await expect(askLink(page)).toHaveAttribute('href', `${ASK}ja-morant-game-log-with-deni-avdija-without-damian-lillard-last-10-games`)
    await expect(playerBox(page)).toHaveValue('Ja Morant')
    await expect(page.getByTestId('swap-with')).toHaveText('⇄ Deni Avdija with Ja Morant')
  })

  test('two With players, a team, or Team leaders: no With swap', async ({ page }) => {
    await page.goto('/?player=Deni+Avdija&with=Ja+Morant&with=Damian+Lillard')
    await expect(question(page)).toContainText('with Ja Morant and Damian Lillard')
    await expect(page.getByTestId('swap-with')).toHaveCount(0)
    await page.goto('/?player=Trail+Blazers&with=Ja+Morant')
    await expect(question(page)).toContainText('with Ja Morant')
    await expect(page.getByTestId('swap-with')).toHaveCount(0)
    await page.goto('/?player=Deni+Avdija&with=Ja+Morant')
    await expect(page.getByTestId('swap-with')).toBeVisible()
    await place(page, 'Team leaders').click()
    await expect(page.getByTestId('swap-with')).toHaveCount(0)
  })

  test('Vs and With both set: they would not fit one line, so one "⇄ Swap" opens the two choices', async ({ page }) => {
    await page.goto('/?player=Shai+Gilgeous-Alexander&with=Jalen+Williams&vs=Giannis+Antetokounmpo')
    const menu = page.getByTestId('swap-menu')
    await expect(menu).toHaveText('⇄ Swap')
    await expect(page.getByTestId('swap-with')).toHaveCount(0)
    expect(await actionTops(page)).toBe(2)
    await menu.click()
    await expect(menu).toHaveAttribute('aria-expanded', 'true')
    await expect(page.getByRole('group', { name: 'Swap which players' }).getByRole('button')).toHaveText([
      '⇄ Giannis Antetokounmpo vs Shai Gilgeous-Alexander',
      '⇄ Jalen Williams with Shai Gilgeous-Alexander',
    ])
    await page.getByTestId('swap-with').click()
    await expect(question(page)).toHaveText('Jalen Williams stats vs Giannis Antetokounmpo with Shai Gilgeous-Alexander')
    await expect(page.getByRole('group', { name: 'Swap which players' })).toHaveCount(0)
    await expectCleanLayout(page)
  })
})

test('SM-30 on a wide screen: Vs and With both set, both named buttons on one line', async ({ page }) => {
  await page.setViewportSize({ width: 2300, height: 1200 })
  await page.goto('/?player=Deni+Avdija&with=Ja+Morant&vs=Devin+Booker')
  await expect(page.getByTestId('swap-vs')).toHaveText('⇄ Devin Booker vs Deni Avdija')
  await expect(page.getByTestId('swap-with')).toHaveText('⇄ Ja Morant with Deni Avdija')
  await expect(page.getByTestId('swap-menu')).toHaveCount(0)
  const tops = await page
    .getByRole('region', { name: 'Your question' })
    .locator(':is(a, button):not([data-testid="bio"] *, [data-testid="sites"] *)')
    .evaluateAll((els) => new Set(els.map((el) => Math.round(el.getBoundingClientRect().top))).size)
  expect(tops).toBe(1)
  await page.getByTestId('swap-vs').click()
  await expect(question(page)).toHaveText('Devin Booker stats vs Deni Avdija with Ja Morant')
})
