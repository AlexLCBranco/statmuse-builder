import { describe, expect, it } from 'vitest'

import { readSeasonStats, seasonGroups, seasonStatsUrl, seasonText } from './season'

/** ESPN's answer, cut down to the numbers the line reads (and one it does not). */
const answer = (numbers: Record<string, number | string>) => ({
  splits: {
    categories: [
      { name: 'general', stats: [{ name: 'avgFouls', value: 2, displayValue: '2.0' }] },
      { name: 'offensive', stats: Object.entries(numbers).map(([name, shown]) => ({ name, value: Number(shown), displayValue: String(shown) })) },
    ],
  },
})
const ALL = {
  gamesPlayed: 42,
  avgMinutes: '31.2',
  avgPoints: '18.4',
  avgRebounds: '4.1',
  avgAssists: '6.3',
  fieldGoalPct: '44.1',
  fieldGoalsAttempted: 600,
  threePointPct: '36.8',
  threePointFieldGoalsAttempted: 200,
  freeThrowPct: '81.0',
  freeThrowsAttempted: 150,
}
const words = (numbers: Record<string, number | string>) => seasonGroups(readSeasonStats(answer(numbers))!).map((group) => group.join(' · '))

describe("a player's numbers this season (SM-41)", () => {
  it('asks ESPN for his regular season', () => {
    expect(seasonStatsUrl('5104157', 2027)).toBe('https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba/seasons/2027/types/2/athletes/5104157/statistics?lang=en&region=us')
  })

  it('reads main numbers, then shooting, then games', () => {
    expect(words(ALL)).toEqual(['31.2 MIN · 18.4 PTS · 4.1 REB · 6.3 AST', 'FG 44.1% · 3P 36.8% · FT 81.0%', '42 games'])
    expect(seasonText(readSeasonStats(answer(ALL))!)).toBe(
      'He played 42 games this season. Each game: 31.2 minutes, 18.4 points, 4.1 rebounds and 6.3 assists. He makes 44.1% of all his shots (FG), 36.8% of his 3-pointers (3P) and 81.0% of his free throws (FT).',
    )
  })

  it('leaves out a number ESPN does not have, and a shot he never tried', () => {
    const { avgRebounds: _gone, ...rest } = ALL
    expect(words({ ...rest, threePointPct: '0.0', threePointFieldGoalsAttempted: 0 })).toEqual(['31.2 MIN · 18.4 PTS · 6.3 AST', 'FG 44.1% · FT 81.0%', '42 games'])
    // Tried and missed them all is a real 0%.
    expect(words({ ...ALL, threePointPct: '0.0', threePointFieldGoalsAttempted: 3 })[1]).toBe('FG 44.1% · 3P 0.0% · FT 81.0%')
    expect(words({ gamesPlayed: 1 })).toEqual(['1 game'])
    expect(seasonText({ games: 1 })).toBe('He played 1 game this season.')
  })

  it('is null with no games, or an answer it does not know', () => {
    expect(readSeasonStats(answer({ ...ALL, gamesPlayed: 0 }))).toBeNull()
    for (const odd of [null, undefined, 'x', {}, { error: { code: 404 } }, { splits: {} }]) expect(readSeasonStats(odd)).toBeNull()
  })
})
