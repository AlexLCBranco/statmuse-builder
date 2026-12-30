// Regenerates src/domain/data/salaryswish.ts (SM-43): the roster players
// whose Salary Swish page is not where the usual rule says
// ("Shai Gilgeous-Alexander" is shai-gilgeousalexander), and the ones the
// site has no page for. Run: npm run sync:salaryswish (after sync:bios).
//
// Source: the site's 30 team pages, which link every player's own page, read
// in the repo's browser one at a time with a pause between them (its
// robots.txt allows them). A roster player no team page lists, or listed
// twice under one name, gets his usual address opened: it counts only when
// the page is about a player of that name. Still nothing (a nickname: "Bub
// Carrington" is Carlton there): the pages that share a word of his name are
// opened, and one counts only when it has the birth date ESPN has for him (a
// day apart is fine: the sites differ by a day for a few). Nothing is guessed.
import { readFileSync, writeFileSync } from 'node:fs'

import { chromium } from '@playwright/test'

import { slugify } from '../src/domain/slug.ts'
import { nameKey } from '../src/domain/transactions.ts'

const SITE = 'https://www.salaryswish.com'
const TEAMS = [
  'celtics', 'nets', 'knicks', 'sixers', 'raptors', 'bulls', 'cavaliers', 'pistons', 'pacers', 'bucks',
  'hawks', 'hornets', 'heat', 'magic', 'wizards', 'warriors', 'clippers', 'lakers', 'suns', 'kings',
  'mavericks', 'rockets', 'grizzlies', 'pelicans', 'spurs', 'nuggets', 'timberwolves', 'thunder', 'trailblazers', 'jazz',
]
const PAUSE = 2500

/** The usual rule, as salarySwishSlug has it. */
const usual = (name) => slugify(name).replace(/-jr$/, 'jr')

const playersFile = readFileSync(new URL('../src/domain/data/players.ts', import.meta.url), 'utf8')
const roster = [...playersFile.slice(playersFile.indexOf('PLAYERS:')).matchAll(/^ {2}"(.+)",?$/gm)].map((m) => m[1])
if (roster.length < 400) throw new Error(`Read only ${roster.length} roster names from players.ts`)

// ESPN's birth dates, as bios.ts has them.
const biosFile = readFileSync(new URL('../src/domain/data/bios.ts', import.meta.url), 'utf8')
const bios = JSON.parse(biosFile.slice(biosFile.indexOf('= {') + 2).trim())
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const MOST_TRIES = 12

const browser = await chromium.launch()
const page = await browser.newPage()
let first = true
async function open(url) {
  if (!first) await new Promise((r) => setTimeout(r, PAUSE))
  first = false
  const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45_000 })
  if (response?.status() !== 200) throw new Error(`${url} answered ${response?.status()}`)
}

/** Is this page about a player born the day ESPN says he was? ("BORN: Jan 30, 2003") */
async function isHis(name, slug) {
  const born = bios[name]?.born
  if (!born) return false
  await open(`${SITE}/players/${slug}`)
  const text = await page.evaluate(() => document.body.innerText)
  const [, month, day, year] = /BORN:\s*([A-Z][a-z]{2})[a-z]* (\d{1,2}), (\d{4})/.exec(text) ?? []
  return Boolean(year) && Math.abs(Date.UTC(year, MONTHS.indexOf(month), day) - Date.parse(born)) <= 86_400_000
}

/** Name key -> every page seen with that name. */
const pages = new Map()
for (const team of TEAMS) {
  await open(`${SITE}/teams/${team}`)
  await page.waitForSelector('a[href^="/players/"]', { state: 'attached', timeout: 20_000 })
  const links = await page.evaluate(() => [...document.querySelectorAll('a[href^="/players/"]')].map((a) => [a.textContent.trim(), a.getAttribute('href').slice('/players/'.length)]))
  if (links.length < 10) throw new Error(`${team}: only ${links.length} players`)
  console.log(`${team}: ${links.length} players`)
  for (const [text, slug] of links) {
    // "Gilgeous-Alexander, Shai"
    const [last, given] = text.split(/,\s*/)
    const key = nameKey(given ? `${given} ${last}` : text)
    if (!key || !slug) continue
    if (!pages.has(key)) pages.set(key, new Set())
    pages.get(key).add(slug)
  }
}

const odd = {}
const none = []
for (const name of roster) {
  const seen = pages.get(nameKey(name))
  if (seen?.has(usual(name))) continue
  if (seen?.size === 1) {
    odd[name] = [...seen][0]
    continue
  }
  await open(`${SITE}/players/${usual(name)}`)
  const title = await page.title()
  if (nameKey(title.split(' Contract and Salary')[0]) === nameKey(name)) continue
  // The pages that share the most words with his name first.
  const words = nameKey(name).split(' ').filter((word) => word.length > 2)
  const near = [...pages]
    .map(([key, slugs]) => ({ slugs, shared: words.filter((word) => key.split(' ').includes(word)).length }))
    .filter((candidate) => candidate.shared > 0)
    .sort((a, b) => b.shared - a.shared)
    .flatMap((candidate) => [...candidate.slugs])
    .slice(0, MOST_TRIES)
  // An unsigned player is on no team page: "Jr." with its dash is the site's other way to write him.
  if (slugify(name) !== usual(name)) near.unshift(slugify(name))
  odd[name] = null
  for (const slug of near) {
    if (!(await isHis(name, slug))) continue
    odd[name] = slug
    break
  }
  if (odd[name]) continue
  none.push(`${name} (${title})`)
}
await browser.close()
if (none.length > roster.length / 5) throw new Error(`${none.length} players without a page: the site changed, nothing saved`)

const today = new Date().toISOString().slice(0, 10)
writeFileSync(
  new URL('../src/domain/data/salaryswish.ts', import.meta.url),
  `/**
 * The roster players whose Salary Swish page has another name than the usual
 * rule gives (see salarySwishSlug), and null for a player the site has no
 * page for (SM-43).
 *
 * Source: the links on Salary Swish's 30 team pages, synced ${today}.
 * Generated by scripts/sync-salaryswish.mjs (\`npm run sync:salaryswish\`);
 * don't edit by hand.
 */
export const SALARY_SWISH_PAGES: Readonly<Record<string, string | null>> = ${JSON.stringify(odd, null, 2)}
`,
)
console.log(`${roster.length} roster players, ${Object.keys(odd).length - none.length} with another address, ${none.length} without a page: ${none.join('; ')}`)
