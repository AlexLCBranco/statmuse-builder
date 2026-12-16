import { describe, expect, it } from 'vitest'

import { DEFAULT_QUERY, type QueryState } from './query'
import { whiteboardPaste } from './whiteboard'

const WEMBY = '5104157'
/** Victor Wembanyama, last 2 games: a question the card can draw. */
const q = (overrides: Partial<QueryState> = {}): QueryState => ({
  ...DEFAULT_QUERY,
  player: 'Victor Wembanyama',
  period: 'last 5 games',
  ...overrides,
})
const paste = (query: QueryState, espn: string | null = WEMBY) => {
  const text = whiteboardPaste(query, espn)
  return text === null ? null : (JSON.parse(text) as Record<string, unknown>)
}

describe('whiteboardPaste: what is copied', () => {
  it('is the one line of JSON the gauntlet reads, with the StatMuse page', () => {
    const text = whiteboardPaste(q({ opponent: ['Celtics'], lastN: '2', stat: 'points' }), WEMBY)
    expect(text).toBe(
      '{"gauntlet":"stats","v":1,"espn":"5104157","player":"Victor Wembanyama","opp":"Celtics","last":2,"stats":["PTS"],' +
        '"statmuse":"https://www.statmuse.com/nba/ask/victor-wembanyama-points-vs-celtics-last-2-games"}',
    )
    expect(text).not.toContain('\n')
  })

  it('leaves out the opponent when there is none, and the stats for All stats', () => {
    expect(paste(q({ period: 'last 10 games' }))).toEqual({
      gauntlet: 'stats',
      v: 1,
      espn: WEMBY,
      player: 'Victor Wembanyama',
      last: 10,
      statmuse: 'https://www.statmuse.com/nba/ask/victor-wembanyama-stats-last-10-games',
    })
  })

  it('takes a typed last N over the period chips, and trims the name', () => {
    expect(paste(q({ player: '  Victor Wembanyama ', lastN: '7' }))).toMatchObject({ player: 'Victor Wembanyama', last: 7 })
  })

  it('names each stat as the card does', () => {
    const cases: [string, string][] = [
      ['points', 'PTS'],
      ['rebounds', 'REB'],
      ['assists', 'AST'],
      ['field goals attempted', 'FG'],
      ['field goals made', 'FG'],
      ['three pointers attempted', '3PT'],
      ['three pointers made', '3PT'],
      ['steals', 'STL'],
      ['blocks', 'BLK'],
      ['turnovers', 'TO'],
      ['minutes', 'MIN'],
    ]
    for (const [stat, label] of cases) expect(paste(q({ stat }))?.stats).toEqual([label])
  })

  it('works in Game by game too', () => {
    expect(paste(q({ view: 'gamelog', stat: 'rebounds' }))).toMatchObject({
      stats: ['REB'],
      statmuse: 'https://www.statmuse.com/nba/ask/victor-wembanyama-rebounds-game-log-last-5-games',
    })
  })
})

describe('whiteboardPaste: questions the card cannot draw', () => {
  const off: [string, QueryState, string | null][] = [
    ['no player', q({ player: '' }), WEMBY],
    ['no ESPN id (not on a roster, or still loading)', q(), null],
    ['team leaders', q({ mode: 'leaders', team: 'Spurs', stat: 'points' }), WEMBY],
    ['a team in the Player box', q({ player: 'Spurs' }), WEMBY],
    ['a quarter', q({ quarter: 'in the 4th quarter' }), WEMBY],
    ['without a teammate', q({ without: ['De’Aaron Fox'] }), WEMBY],
    ['with a teammate', q({ withPlayer: ['De’Aaron Fox'] }), WEMBY],
    ['vs a player', q({ vsPlayer: 'Jayson Tatum' }), WEMBY],
    ['home or away', q({ court: 'at home' }), WEMBY],
    ['a back-to-back', q({ rest: 'on the second night of a back to back' }), WEMBY],
    ['wins only', q({ result: 'in wins' }), WEMBY],
    ['this season', q({ period: 'this season' }), WEMBY],
    ['Any period', q({ period: '' }), WEMBY],
    ['last season', q({ period: 'last season' }), WEMBY],
    ['the playoffs', q({ period: 'in the playoffs' }), WEMBY],
    ['career', q({ period: 'career' }), WEMBY],
    ['career highs', q({ view: 'best', stat: 'points' }), WEMBY],
    ['season highs', q({ view: 'season', stat: 'points' }), WEMBY],
  ]
  for (const [name, query, espn] of off) {
    it(`is off for ${name}`, () => expect(whiteboardPaste(query, espn)).toBeNull())
  }
})

describe('SM-23: the card takes one opponent', () => {
  it('two opponents: the card cannot draw it', () => {
    expect(whiteboardPaste(q({ opponent: ['Lakers', 'Celtics'] }), WEMBY)).toBeNull()
    expect(whiteboardPaste(q({ opponent: ['Lakers'] }), WEMBY)).toContain('"opp":"Lakers"')
  })
})
