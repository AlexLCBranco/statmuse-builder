// Regenerates src/domain/data/stints.ts (SM-31): every NBA team each roster
// player has played for, oldest first, and how he got to each one.
// Run: npm run sync:teams  (after npm run sync:bios: it uses the players,
// ESPN ids, draft spots and teams in bios.ts).
//
// Sources (both free, no key), tried 2026-12-18:
// - ESPN's season log of each player (sports.core.api.espn.com): the teams
//   he played for, season by season, with each team's name in that season.
// - NBA.com's player movement list (one file, every trade, signing and waiver
//   claim since July 2015): how he got to each team.
// Basketball-Reference's Transactions part was the other candidate; it
// answers scripts with a Cloudflare bot check (403), so it is not used.
// The rules that turn these into stints are in src/domain/teams.ts (shared
// with the app and its tests); a stint the sources can't explain gets no
// "how", never a guess.
import { readFileSync, writeFileSync } from 'node:fs'

import { buildStints, parseMoves, playerKey } from '../src/domain/teams.ts'

const SITE = 'https://site.api.espn.com/apis/site/v2/sports/basketball/nba'
const CORE = 'https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba'
const Q = '?lang=en&region=us'
const MOVES = 'https://stats.nba.com/js/data/playermovement/NBA_Player_Movement.json'
const WORKERS = 8

async function getJson(url, init, tries = 3) {
  const https = url.replace(/^http:/, 'https:')
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(https, { signal: AbortSignal.timeout(30_000), ...init })
      if (res.status === 404) return null
      if (!res.ok) throw new Error(`${res.status} ${https}`)
      return await res.json()
    } catch (error) {
      if (i >= tries) throw error
      await new Promise((r) => setTimeout(r, 500 * i))
    }
  }
}
const cache = new Map()
const cached = (url) => {
  if (!cache.has(url)) cache.set(url, getJson(url))
  return cache.get(url)
}

/** ESPN's short team names, as the NBA writes them (same map as sync-bios.mjs). */
const TRICODE = { SA: 'SAS', GS: 'GSW', NY: 'NYK', NO: 'NOP', UTAH: 'UTA', WSH: 'WAS', NJ: 'BKN', PHX: 'PHX' }

const biosFile = readFileSync(new URL('../src/domain/data/bios.ts', import.meta.url), 'utf8')
const bios = JSON.parse(biosFile.slice(biosFile.indexOf('= {') + 2).trim())

const { season } = await getJson(`${SITE}/teams/1/roster`)
// NBA.com may turn away a computer in a data centre, where the daily update
// runs (SM-47). Then what the last sync knew is kept (how he got to each team),
// and a new team shows a dash until a sync that can read the list.
const { STINTS: known } = await import('../src/domain/data/stints.ts')
let allMoves = null
try {
  allMoves = parseMoves(await getJson(MOVES, { headers: { referer: 'https://www.nba.com/', 'user-agent': 'Mozilla/5.0' } }))
} catch (error) {
  console.warn(`::warning::NBA.com's list of moves did not answer (${error.message}): how players got to a new team is not known today`)
}
const movesOf = new Map()
for (const move of allMoves ?? []) movesOf.set(playerKey(move.player), [...(movesOf.get(playerKey(move.player)) ?? []), move])

/** The franchise's code today (ESPN keeps one id per franchise: Seattle and Oklahoma City are one). */
const franchise = async (id) => {
  const team = await cached(`${CORE}/teams/${id}${Q}`)
  return team ? (TRICODE[team.abbreviation] ?? team.abbreviation) : null
}

const names = Object.keys(bios).sort()
const stints = {}
const noMoves = []
let next = 0
await Promise.all(
  Array.from({ length: WORKERS }, async () => {
    while (next < names.length) {
      const name = names[next++]
      const bio = bios[name]
      const log = await getJson(`${CORE}/athletes/${bio.espn}/statisticslog${Q}`)
      const seasons = []
      for (const entry of log?.entries ?? []) {
        const year = Number(entry.season?.$ref?.match(/seasons\/(\d+)/)?.[1])
        const teams = []
        for (const stat of entry.statistics ?? []) {
          if (stat.type !== 'team' || !stat.team?.$ref) continue
          const id = stat.team.$ref.match(/teams\/(\d+)/)?.[1]
          const [code, team] = await Promise.all([franchise(id), cached(stat.team.$ref)])
          if (code && team?.displayName) teams.push({ code, name: team.displayName })
        }
        if (year) seasons.push({ year, teams })
      }
      const moves = movesOf.get(playerKey(name)) ?? []
      const list = buildStints(seasons, moves, bio.draft)
      if (!allMoves)
        for (const stint of list) {
          const how = known[name]?.find((s) => s.code === stint.code && s.from === stint.from)?.how
          if (how) stint.how = how
        }
      if (list.length) stints[name] = list
      if (allMoves && !moves.length && list.some((s) => s.to >= 2017)) noMoves.push(name)
      if (next % 100 === 0) console.log(`${next}/${names.length}`)
    }
  }),
)

const sorted = Object.fromEntries(Object.keys(stints).sort().map((name) => [name, stints[name]]))
const today = new Date().toISOString().slice(0, 10)
writeFileSync(
  new URL('../src/domain/data/stints.ts', import.meta.url),
  `import type { Stint } from '../teams'

/**
 * Each roster player's NBA teams, oldest first, and how he got to each one
 * (SM-31). A player with no NBA games yet is left out; a stint with no "how"
 * is one the sources don't explain.
 *
 * Sources: ESPN's season logs and NBA.com's player movement list (moves since
 * July 2015), ${season.displayName}, synced ${today}. Generated by
 * scripts/sync-teams.mjs (\`npm run sync:teams\`); don't edit by hand. Loaded
 * with the background data, after a player is picked.
 */
export const STINTS_SYNCED = '${today}'

/** This season, by the year it ends: 2027 is 2026-27. */
export const STINTS_SEASON = ${season.year}

export const STINTS: Readonly<Record<string, readonly Stint[]>> = ${JSON.stringify(sorted)}
`,
)
const stays = Object.values(sorted).flat()
console.log(`${season.displayName}: ${names.length} players, ${Object.keys(sorted).length} with teams, ${stays.length} stints, ${stays.filter((s) => s.how).length} with a "how"`)
console.log(`${allMoves?.length ?? 'No'} moves read; players since 2016-17 with no move found by name (${noMoves.length}): ${noMoves.join(', ')}`)
