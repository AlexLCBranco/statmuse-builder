/**
 * The second line about a player (SM-41): his main numbers this season and
 * how he shoots. The page reads them from ESPN when he is picked, so they are
 * today's. This file only says where they are and how they read. A number
 * ESPN does not have is left out, never guessed.
 */

/** This season's numbers, written as ESPN writes them ("31.2", "44.1"). */
export interface SeasonStats {
  games: number
  minutes?: string
  points?: string
  rebounds?: string
  assists?: string
  /** Shots made out of 100, all shots. Missing: he has not tried one (the same for the two below). */
  fieldGoals?: string
  threes?: string
  freeThrows?: string
}

/** ESPN's record of one player's regular season; `season` is the year it ends (2027 is 2026-27). */
export function seasonStatsUrl(espnId: string, season: number): string {
  return `https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba/seasons/${season}/types/2/athletes/${espnId}/statistics?lang=en&region=us`
}

interface EspnStat {
  name?: string
  value?: number
  displayValue?: string
}

/** The numbers in ESPN's answer, or null when it is not the answer we know or he has no games in it. */
export function readSeasonStats(answer: unknown): SeasonStats | null {
  const categories = (answer as { splits?: { categories?: { stats?: EspnStat[] }[] } } | null)?.splits?.categories
  if (!Array.isArray(categories)) return null
  const all = categories.flatMap((category) => category.stats ?? [])
  const find = (name: string) => all.find((stat) => stat.name === name)
  const games = find('gamesPlayed')?.value
  if (typeof games !== 'number' || !(games > 0)) return null
  const shown = (name: string): string | undefined => {
    const text = find(name)?.displayValue
    return text && /^\d+(\.\d+)?$/.test(text) ? text : undefined
  }
  // No tries: ESPN says 0%, which reads as "missed them all". Left out instead.
  const percent = (name: string, tries: string) => ((find(tries)?.value ?? 0) > 0 ? shown(name) : undefined)
  return {
    games,
    minutes: shown('avgMinutes'),
    points: shown('avgPoints'),
    rebounds: shown('avgRebounds'),
    assists: shown('avgAssists'),
    fieldGoals: percent('fieldGoalPct', 'fieldGoalsAttempted'),
    threes: percent('threePointPct', 'threePointFieldGoalsAttempted'),
    freeThrows: percent('freeThrowPct', 'freeThrowsAttempted'),
  }
}

/** The parts there are: a number ESPN does not have leaves no gap. */
const kept = (parts: (string | undefined)[]): string[] => parts.filter((part) => part !== undefined)

/**
 * The line in groups, each split by dots: "31.2 MIN · 18.4 PTS · 4.1 REB ·
 * 6.3 AST", then "FG 44.1% · 3P 36.8% · FT 81.0%", then "42 games".
 */
export function seasonGroups(stats: SeasonStats): string[][] {
  const main = [
    stats.minutes && `${stats.minutes} MIN`,
    stats.points && `${stats.points} PTS`,
    stats.rebounds && `${stats.rebounds} REB`,
    stats.assists && `${stats.assists} AST`,
  ]
  const shooting = [
    stats.fieldGoals && `FG ${stats.fieldGoals}%`,
    stats.threes && `3P ${stats.threes}%`,
    stats.freeThrows && `FT ${stats.freeThrows}%`,
  ]
  const games = [`${stats.games} ${stats.games === 1 ? 'game' : 'games'}`]
  return [kept(main), kept(shooting), games].filter((group) => group.length > 0)
}

const list = (parts: string[]): string => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`)

/** The same in whole words, for the details and the line's hover: no short forms to look up. */
export function seasonText(stats: SeasonStats): string {
  const main = kept([
    stats.minutes && `${stats.minutes} minutes`,
    stats.points && `${stats.points} points`,
    stats.rebounds && `${stats.rebounds} rebounds`,
    stats.assists && `${stats.assists} assists`,
  ])
  const shooting = kept([
    stats.fieldGoals && `${stats.fieldGoals}% of all his shots (FG)`,
    stats.threes && `${stats.threes}% of his 3-pointers (3P)`,
    stats.freeThrows && `${stats.freeThrows}% of his free throws (FT)`,
  ])
  const played = `He played ${stats.games} ${stats.games === 1 ? 'game' : 'games'} this season.`
  return [played, main.length > 0 && `Each game: ${list(main)}.`, shooting.length > 0 && `He makes ${list(shooting)}.`].filter(Boolean).join(' ')
}

/** ESPN has no games of his this season. */
export const NO_GAMES = 'No games yet this season'
