import type { TeamInfo } from './teamInfo'

/**
 * Reads ESPN's answers for `scripts/sync-team-info.mjs` (SM-45). Only types
 * are imported, so the script runs this same file under Node.
 */

interface EspnStat {
  name?: string
  type?: string
  value?: number
  summary?: string
  displayValue?: string
}

interface EspnStandings {
  children?: { abbreviation?: string; standings?: { entries?: { team: { id: string; name: string }; stats: EspnStat[] }[] } }[]
}

export type SyncedTeam = TeamInfo & { id: string; name: string }

/**
 * Every team's record and place. Throws unless there are 30 teams, 15 in each
 * conference, in places 1 to 15 with no better record below a worse one:
 * a half answer must never replace good data.
 */
export function readStandings(answer: EspnStandings): SyncedTeam[] {
  const teams: SyncedTeam[] = []
  for (const group of answer.children ?? []) {
    const conference = group.abbreviation
    if (conference !== 'East' && conference !== 'West') throw new Error(`Unknown conference: ${conference}`)
    const entries = (group.standings?.entries ?? []).map(({ team, stats }) => {
      const value = (name: string) => stats.find((s) => s.name === name)?.value
      const summary = (type: string) => stats.find((s) => s.type === type)?.summary
      const wins = value('wins')
      const losses = value('losses')
      const place = value('playoffSeed')
      if (wins === undefined || losses === undefined || place === undefined) throw new Error(`${team.name}: no record`)
      const home = summary('home')
      const away = summary('road')
      const lastTen = summary('lasttengames')
      const streak = value('streak')
      return {
        id: team.id,
        name: team.name,
        wins,
        losses,
        place,
        conference,
        ...(home && { home }),
        ...(away && { away }),
        ...(lastTen && { lastTen }),
        ...(streak && { streak }),
      } satisfies SyncedTeam
    })
    entries.sort((a, b) => a.place - b.place)
    const share = (t: SyncedTeam) => (t.wins + t.losses ? t.wins / (t.wins + t.losses) : 0)
    const inOrder = entries.every((t, i) => t.place === i + 1 && (i === 0 || share(t) <= share(entries[i - 1]!) + 1e-9))
    if (entries.length !== 15 || !inOrder) throw new Error(`${conference}: not 15 teams in order`)
    teams.push(...entries)
  }
  if (teams.length !== 30) throw new Error(`${teams.length} teams, not 30`)
  return teams
}

interface EspnSchedule {
  events?: {
    competitions?: {
      neutralSite?: boolean
      venue?: { fullName?: string; address?: { city?: string; state?: string } }
      competitors?: { homeAway?: string; team?: { id?: string } }[]
    }[]
  }[]
}

/** Where the team plays most of its home games, or null when ESPN does not say. */
export function readArena(schedule: EspnSchedule, teamId: string): TeamInfo['arena'] | null {
  const seen = new Map<string, { count: number; arena: NonNullable<TeamInfo['arena']> }>()
  for (const event of schedule.events ?? []) {
    const game = event.competitions?.[0]
    const home = game?.competitors?.find((side) => side.homeAway === 'home')
    const venue = game?.venue
    if (game?.neutralSite || home?.team?.id !== teamId || !venue?.fullName) continue
    // ESPN adds the city to one name: "Toyota Center (Houston)".
    const name = venue.fullName.replace(/\s*\(.*\)$/, '')
    const city = [venue.address?.city, venue.address?.state].filter(Boolean).join(', ')
    const entry = seen.get(name) ?? { count: 0, arena: { name, ...(city && { city }) } }
    entry.count++
    seen.set(name, entry)
  }
  return [...seen.values()].sort((a, b) => b.count - a.count)[0]?.arena ?? null
}
