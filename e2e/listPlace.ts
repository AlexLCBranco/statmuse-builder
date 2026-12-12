import { expect, type Locator, type Page } from './test.js'

/**
 * SM-10: an open suggestion list starts at or below its box's bottom edge,
 * so it never covers what you are typing. Checked again after a beat, since
 * the page can move under the list while it is open.
 */
export async function expectListUnderBox(box: Locator, list: Locator) {
  await expect(list).toBeVisible()
  await expect(list.getByRole('option').first()).toBeVisible()
  const check = async () => {
    const b = await box.boundingBox()
    const l = await list.boundingBox()
    if (!b || !l) throw new Error('box or list not on screen')
    return Math.round(l.y - (b.y + b.height))
  }
  await expect.poll(check).toBeGreaterThanOrEqual(0)
  await box.page().waitForTimeout(300)
  expect(await check()).toBeGreaterThanOrEqual(0)
}

const combo = (page: Page, name: string) => page.getByRole('combobox', { name, exact: true })
const listbox = (page: Page, name: string) => page.getByRole('listbox', { name, exact: true })
const chip = (page: Page, groupName: string, name: string) =>
  page.getByRole('group', { name: groupName, exact: true }).getByRole('button', { name, exact: true })

/**
 * Opens every box that suggests, one at a time, and checks its list sits
 * under it: Player (retyped with a player already chosen, the owner's case),
 * Opponent, Vs player, With, Without, and the Team leaders team box.
 */
export async function expectEveryListUnderItsBox(page: Page, click: (target: Locator) => Promise<void>) {
  const player = combo(page, 'Player')
  await player.fill('LeBron James')
  await player.press('Enter')
  await chip(page, 'Period', 'Career').click()

  // The owner's case: a player is chosen, then one letter typed over him.
  await player.fill('Y')
  await expectListUnderBox(player, listbox(page, 'Players and teams'))
  await player.fill('LeBron James')
  await player.press('Enter')

  const opponent = combo(page, 'Opponent')
  await opponent.fill('la')
  await expectListUnderBox(opponent, listbox(page, 'Teams'))
  await opponent.press('Escape')
  await opponent.fill('')
  await opponent.blur()

  const vs = combo(page, 'Vs player')
  await vs.fill('knue')
  await expectListUnderBox(vs, listbox(page, 'Opponent players'))
  await vs.fill('')
  await vs.blur()

  const withBox = page.getByRole('combobox', { name: 'With', exact: true })
  await withBox.fill('a')
  await expectListUnderBox(withBox, listbox(page, 'Teammates who played'))
  await withBox.fill('')
  await withBox.blur()

  const without = combo(page, 'Without')
  await without.fill('a')
  await expectListUnderBox(without, listbox(page, 'Teammates'))
  await without.fill('')
  await without.blur()

  await click(page.getByTestId('where-tabs').getByRole('button', { name: 'Team leaders', exact: true }))
  const team = combo(page, 'Team')
  await team.fill('c')
  await expectListUnderBox(team, listbox(page, 'Leader teams'))
}
