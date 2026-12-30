/**
 * The safety check of the daily update (SM-47): is the new data believable
 * next to yesterday's? Pure and without imports, so `scripts/sync-daily.mjs`
 * runs this same file under Node.
 */

/**
 * The limits, all here. A normal day is far below them. The biggest real days
 * (the trade deadline, the cuts before a season) can pass one: then the owner
 * looks, and runs the update again with "accept" (see the script).
 */
export const SYNC_LIMITS = {
  /** More players than this gone from the rosters since the last update: stop. */
  gone: 10,
  /** More players than this with another team since the last update: stop. */
  moved: 40,
  /** A field counts as one "most have" when at least this share has it... */
  common: 0.5,
  /** ...and it may be lost by at most this share of those who had it. */
  emptied: 0.05,
} as const

/** What is known of each player (or team), by name. A field that is missing is undefined. */
export type SyncRecords = Readonly<Record<string, Readonly<Record<string, unknown>>>>

export interface SyncSnapshot {
  players: SyncRecords
  teams: SyncRecords
}

const has = (value: unknown): boolean => value !== undefined && value !== null && value !== ''

/** The fields most had before that too many have lost, in words. */
function emptied(before: SyncRecords, after: SyncRecords, who: string): string[] {
  const names = Object.keys(before)
  const fields = new Set(names.flatMap((name) => Object.keys(before[name]!)))
  const problems: string[] = []
  for (const field of fields) {
    const had = names.filter((name) => has(before[name]![field]))
    if (had.length < names.length * SYNC_LIMITS.common) continue
    // Someone who left the list has not lost a field: that is counted apart.
    const lost = had.filter((name) => after[name] && !has(after[name][field]))
    if (lost.length > had.length * SYNC_LIMITS.emptied) problems.push(`"${field}" is now empty for ${lost.length} of the ${had.length} ${who} who had it`)
  }
  return problems
}

/** The players on both lists whose team changed: "Luka Doncic: DAL -> LAL". */
export function movedPlayers(before: SyncRecords, after: SyncRecords): string[] {
  return Object.keys(after)
    .filter((name) => has(before[name]?.team) && has(after[name]!.team) && before[name]!.team !== after[name]!.team)
    .map((name) => `${name}: ${String(before[name]!.team)} -> ${String(after[name]!.team)}`)
}

/** Why the new data must not be saved, one sentence each; empty when it is fine. */
export function syncProblems(before: SyncSnapshot, after: SyncSnapshot): string[] {
  const problems: string[] = []
  const gone = Object.keys(before.players).filter((name) => !after.players[name])
  if (gone.length > SYNC_LIMITS.gone) problems.push(`${gone.length} players are gone (the limit is ${SYNC_LIMITS.gone}): ${gone.join(', ')}`)
  const moved = movedPlayers(before.players, after.players)
  if (moved.length > SYNC_LIMITS.moved) problems.push(`${moved.length} players changed team (the limit is ${SYNC_LIMITS.moved}): ${moved.join(', ')}`)
  const noTeam = Object.keys(before.teams).filter((name) => !after.teams[name])
  if (noTeam.length > 0) problems.push(`Teams are missing: ${noTeam.join(', ')}`)
  return [...problems, ...emptied(before.players, after.players, 'players'), ...emptied(before.teams, after.teams, 'teams')]
}

/** A data file without its sync dates: two files equal here hold the same data. */
export const withoutDates = (text: string): string => text.replace(/\r\n/g, '\n').replace(/(synced |_SYNCED = '|"updated": ")\d{4}-\d{2}-\d{2}/g, '$1')
