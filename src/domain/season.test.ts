import { describe, expect, it } from 'vitest'

import { readSeasonStats, seasonStatsUrl, seasonText, seasonTiles } from './season'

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
const read = (numbers: Record<string, number | string>) => readSeasonStats(answer(numbers))!

describe("a player's numbers this season (SM-41)", () => {
  it('asks ESPN for his regular season', () => {
    expect(seasonStatsUrl('5104157', 2027)).toBe('https://sports.core.api.espn.com/v2/sports/basketball/leagues/nba/seasons/2027/types/2/athletes/5104157/statistics?lang=en&region=us')
  })

  it('reads the numbers; the card shows four, the hover says all in words (SM-51)', () => {
    expect(seasonTiles(read(ALL))).toEqual([
      { label: 'min', value: '31.2' },
      { label: 'pts', value: '18.4' },
      { label: 'reb', value: '4.1' },
      { label: 'ast', value: '6.3' },
    ])
    // While they load: the same tiles, with dashes.
    expect(seasonTiles(null).map((tile) => tile.value)).toEqual(['–', '–', '–', '–'])
    expect(seasonText(readSeasonStats(answer(ALL))!)).toBe(
      'He played 42 games this season. Each game: 31.2 minutes, 18.4 points, 4.1 rebounds and 6.3 assists. He makes 44.1% of all his shots (FG), 36.8% of his 3-pointers (3P) and 81.0% of his free throws (FT).',
    )
  })

  it('leaves out a number ESPN does not have, and a shot he never tried', () => {
    const { avgRebounds: _gone, ...rest } = ALL
    const some = read({ ...rest, threePointPct: '0.0', threePointFieldGoalsAttempted: 0 })
    expect(seasonTiles(some).map((tile) => tile.value)).toEqual(['31.2', '18.4', '–', '6.3'])
    expect(seasonText(some)).toBe('He played 42 games this season. Each game: 31.2 minutes, 18.4 points and 6.3 assists. He makes 44.1% of all his shots (FG) and 81.0% of his free throws (FT).')
    // Tried and missed them all is a real 0%.
    expect(read({ ...ALL, threePointPct: '0.0', threePointFieldGoalsAttempted: 3 }).threes).toBe('0.0')
    expect(seasonText({ games: 1 })).toBe('He played 1 game this season.')
  })

  it('is null with no games, or an answer it does not know', () => {
    expect(readSeasonStats(answer({ ...ALL, gamesPlayed: 0 }))).toBeNull()
    for (const odd of [null, undefined, 'x', {}, { error: { code: 404 } }, { splits: {} }]) expect(readSeasonStats(odd)).toBeNull()
  })
})
