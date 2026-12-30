// The daily update (SM-47): runs the ESPN syncs in their order, checks the
// result, and keeps it only when it is believable and something really changed.
// Run by .github/workflows/daily-data.yml; by hand: npm run sync:daily
//
// - A sync fails, or the check (src/domain/syncCheck.ts, with its limits) finds
//   something odd: yesterday's files come back and it exits 1.
// - Only the sync dates changed: yesterday's files come back and it exits 0,
//   so there is nothing to commit and nothing to deploy.
// - "--accept" skips the check, for a big change that is real (the trade
//   deadline, the cuts before a season). Look at what it said first.
//
// Not here: Basketball-Reference (it turns scripts away), Salary Swish (needs
// a browser) and the hometowns' map spots. Those stay by hand.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

import { movedPlayers, syncProblems, withoutDates } from '../src/domain/syncCheck.ts'

const STEPS = [['sync-players.mjs'], ['sync-bios.mjs', '--keep-crafted'], ['sync-faces.mjs'], ['sync-salaries.mjs'], ['sync-teams.mjs'], ['sync-team-info.mjs']]
/** One sync normally takes well under 2 minutes. */
const STEP_LIMIT = 10 * 60_000

const DATA = '../src/domain/data'
const FILES = [...['players', 'bios', 'faces', 'salaries', 'stints', 'teamInfo'].map((name) => `${DATA}/${name}.ts`), '../data/players.json'].map((path) => new URL(path, import.meta.url))

const read = () => FILES.map((file) => (existsSync(file) ? readFileSync(file, 'utf8') : ''))

/** Everything the files know, one record per player and per team. `when` makes Node read them anew. */
async function snapshot(when) {
  const load = (name) => import(new URL(`${DATA}/${name}.ts?${when}`, import.meta.url).href)
  const [{ PLAYERS }, { BIOS }, { FACES }, { SALARIES }, { STINTS }, { TEAM_INFO }] = await Promise.all(['players', 'bios', 'faces', 'salaries', 'stints', 'teamInfo'].map(load))
  return {
    players: Object.fromEntries(PLAYERS.map((name) => [name, { ...BIOS[name], ...FACES[name], ...SALARIES[name], stints: STINTS[name] }])),
    teams: TEAM_INFO,
  }
}

const accept = process.argv.includes('--accept')
const old = read()
const putBack = () => FILES.forEach((file, i) => writeFileSync(file, old[i]))
function fail(reasons) {
  putBack()
  // "::error::" shows the reason on the run's page on GitHub.
  for (const reason of reasons) console.error(`::error::${reason}`)
  console.error("Nothing was saved: yesterday's data stays.")
  process.exit(1)
}

const before = await snapshot('before')
for (const [script, ...args] of STEPS) {
  console.log(`--- ${script}`)
  const run = spawnSync(process.execPath, [fileURLToPath(new URL(script, import.meta.url)), ...args], { stdio: 'inherit', timeout: STEP_LIMIT })
  if (run.status !== 0) fail([`${script} failed${run.error ? ` (${run.error.message})` : ''}`])
}

let after
try {
  after = await snapshot('after')
} catch (error) {
  fail([`The new files can't be read: ${error.message}`])
}
const problems = syncProblems(before, after)
if (problems.length && !accept) fail(problems)
for (const problem of problems) console.warn(`Accepted by hand: ${problem}`)

const changed = read().some((text, i) => withoutDates(text) !== withoutDates(old[i]))
if (!changed) {
  putBack()
  console.log('Nothing changed since the last update: the files stay as they were.')
} else {
  const names = (a, b) => Object.keys(a.players).filter((name) => !b.players[name])
  const say = (what, list) => list.length && console.log(`${what} (${list.length}): ${list.join(', ')}`)
  say('New team', movedPlayers(before.players, after.players))
  say('New on a roster', names(after, before))
  say('No longer on a roster', names(before, after))
  console.log('New data saved.')
}
