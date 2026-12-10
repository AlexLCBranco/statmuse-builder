import { describe, expect, it } from 'vitest'

import { DEFAULT_QUERY, type QueryState } from './query'
import { shareContent } from './share'

const q = (overrides: Partial<QueryState>): QueryState => ({ ...DEFAULT_QUERY, ...overrides })

describe('shareContent', () => {
  it('shares the question as the text and the StatMuse link as the url', () => {
    expect(shareContent(q({ player: 'Jayson Tatum', stat: 'points', period: 'last 10 games' }))).toEqual({
      text: 'Jayson Tatum points last 10 games',
      url: 'https://www.statmuse.com/nba/ask/jayson-tatum-points-last-10-games',
    })
  })

  it('works for team leaders too', () => {
    expect(shareContent(q({ mode: 'leaders', team: 'Celtics', stat: 'points' }))).toEqual({
      text: 'Celtics points leaders',
      url: 'https://www.statmuse.com/nba/ask/celtics-points-leaders',
    })
  })

  it('shares nothing while there is no player or team', () => {
    expect(shareContent(q({ player: '' }))).toBeNull()
    expect(shareContent(q({ mode: 'leaders', team: '' }))).toBeNull()
  })
})
