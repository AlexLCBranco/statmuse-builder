import { readFileSync } from 'node:fs'

/**
 * The pay the page should show, worked out here from the synced file. The daily update (SM-47) changes pay whenever a
 * contract is signed, so a test that had it typed in would fail the next morning with nothing wrong in the app.
 * The wording itself ("2 more yrs", "$2M") has fixed examples in src/domain/bio.test.ts.
 */
const file = readFileSync(new URL('../src/domain/data/salaries.ts', import.meta.url), 'utf8')
const SEASON = Number(/SALARIES_SEASON = (\d+)/.exec(file)![1])
const SALARIES = JSON.parse(/^export const SALARIES: .*? = (\{.*\})/m.exec(file)![1]!) as Record<string, { pay: number; lastSeason?: number }>

/** "$16.9M · 5 more yrs ↗", or '' for a player with no pay in the data. */
export function payText(name: string): string {
  const salary = SALARIES[name]
  if (!salary) return ''
  const left = (salary.lastSeason ?? 0) - SEASON
  const years = left < 0 ? '' : left === 0 ? ' · last year' : left === 1 ? ' · 1 more yr' : ` · ${left} more yrs`
  return `$${(salary.pay / 1e6).toFixed(1).replace(/\.0$/, '')}M${years} ↗`
}

/** The same as one part of his line, with its dot: "·$16.9M · 5 more yrs ↗", or ''. */
export const payPart = (name: string) => (payText(name) ? `·${payText(name)}` : '')

/** What the hover on his pay says first. */
export function payHover(name: string): string {
  const { pay, lastSeason } = SALARIES[name]!
  const label = (year: number) => `${year - 1}-${String(year).slice(2)}`
  const ends = lastSeason ? ` His deal ends after the ${label(lastSeason)} season (per ESPN).` : ''
  return `He is paid $${pay.toLocaleString('en-US')} this season (${label(SEASON)}).${ends}`
}

/** One of these players who has no pay in the data today. */
export function withoutPay(names: string[]): string {
  const name = names.find((n) => !SALARIES[n])
  if (!name) throw new Error(`All of these have pay in the data now, pick others: ${names.join(', ')}`)
  return name
}
