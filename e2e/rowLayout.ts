import { expect, type Page } from './test.js'

/** One filter as laid out on screen (SM-27). */
export interface FieldBox {
  label: string
  /** Left edge of the filter's box (chips or text box). */
  boxX: number
  /** Left edge of the label's column. */
  labelX: number
  /** Gap from the label's word to its "?", or null if it has none. */
  helpGap: number | null
  /** Gap from the "?" circle to the box, or null. */
  helpToBox: number | null
  height: number
}

/** Picks a player so every filter row shows (With and Without need one). */
export async function showEveryRow(page: Page): Promise<void> {
  await page.getByRole('combobox', { name: 'Player', exact: true }).fill('Victor Wembanyama')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('combobox', { name: 'Without' })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
}

/** Every filter under the player box, row by row. */
export async function fieldBoxes(page: Page): Promise<FieldBox[][]> {
  return page.evaluate(() =>
    [...document.querySelectorAll('[data-testid=filter-row]')].map((row) =>
      [...row.children].map((field) => {
        const [label, control] = [...field.children] as HTMLElement[]
        const word = label.querySelector('label') ?? label
        const dot = label.querySelector('button span')
        const box = (control.firstElementChild ?? control).getBoundingClientRect()
        const wordRight = word === label ? null : word.getBoundingClientRect().right
        const dotBox = dot?.getBoundingClientRect()
        return {
          label: word.textContent!.trim(),
          boxX: box.x,
          labelX: label.getBoundingClientRect().x,
          helpGap: dotBox && wordRight !== null ? dotBox.x - wordRight : null,
          helpToBox: dotBox ? box.x - dotBox.right : null,
          height: field.getBoundingClientRect().height,
        }
      }),
    ),
  )
}

/**
 * SM-27: the boxes of one column start on the same line, every "?" sits the
 * same small gap after its word, and no "?" reaches into the gap before its
 * box (it used to touch the Opponent box).
 */
export function expectRowsLinedUp(rows: FieldBox[][], columns: 'desktop' | 'phone'): void {
  const fields = rows.flat()
  const byColumn = new Map<number, FieldBox[]>()
  for (const field of fields) {
    // On a phone every field is one column; on desktop a field's column is where its label starts.
    const key = columns === 'phone' ? 0 : Math.round(field.labelX)
    byColumn.set(key, [...(byColumn.get(key) ?? []), field])
  }
  // The first column, and the second column of the rows of text boxes.
  const checked = columns === 'phone' ? [fields] : [...byColumn.values()].filter((column) => column.length > 1 && column.some((f) => f.helpGap !== null))
  expect(checked.length).toBeGreaterThan(0)
  for (const column of checked) {
    const first = column[0].boxX
    for (const field of column) expect(Math.abs(field.boxX - first), `${field.label} box starts with the others`).toBeLessThanOrEqual(1)
  }
  const helped = fields.filter((f) => f.helpGap !== null)
  expect(helped.map((f) => f.label)).toEqual(['Opponent', 'With', 'Without'])
  for (const field of helped) {
    expect(Math.abs(field.helpGap! - helped[0].helpGap!), `${field.label}'s "?" gap`).toBeLessThanOrEqual(1)
    if (columns === 'desktop') expect(field.helpToBox!, `${field.label}'s "?" stays off the box`).toBeGreaterThanOrEqual(8)
  }
}

/** No row is taller than it was before SM-27 (measured on v0.42.0). */
export function expectHeightsAtMost(rows: FieldBox[][], before: number[]): void {
  const heights = rows.map((row) => Math.max(...row.map((f) => f.height)))
  expect(heights.length).toBe(before.length)
  heights.forEach((height, i) => expect(height, `row ${i + 1}`).toBeLessThanOrEqual(before[i] + 1))
}
