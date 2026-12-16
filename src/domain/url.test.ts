import { describe, expect, it } from 'vitest'

import { DEFAULT_QUERY, type QueryState } from './query'
import { queryToSearch, searchToQuery } from './url'

const q = (changes: Partial<QueryState>): QueryState => ({ ...DEFAULT_QUERY, ...changes })

describe('queryToSearch', () => {
  it('is the plain address for the factory screen', () => {
    expect(queryToSearch(DEFAULT_QUERY)).toBe('')
  })

  it('writes only what differs from the factory defaults', () => {
    expect(queryToSearch(q({ player: 'LeBron James', stat: 'points', period: 'last 10 games' }))).toBe(
      '?player=LeBron+James&stat=points&period=last+10+games',
    )
  })

  it('writes every field under its own name', () => {
    const full = q({
      mode: 'leaders', view: 'gamelog', player: 'A B', team: 'Celtics', stat: 'assists', quarter: 'in the 4th quarter',
      court: 'at home', opponent: ['Lakers'], vsPlayer: 'C D', withPlayer: ['G H'], without: ['E F'], rest: 'on the second night of a back to back',
      result: 'in wins', period: 'career', lastN: '7',
    })
    expect([...new URLSearchParams(queryToSearch(full)).keys()]).toEqual([
      'mode', 'view', 'player', 'team', 'stat', 'quarter', 'court', 'opponent', 'vs', 'with', 'without', 'rest', 'result', 'period', 'lastN',
    ])
  })

  it('names the mode when the factory screen is not the start screen', () => {
    const start = q({ period: 'this season' })
    expect(queryToSearch(DEFAULT_QUERY, start)).toBe('?mode=player')
    expect(queryToSearch(start, start)).toBe('?period=this+season')
  })
})

describe('searchToQuery', () => {
  it('gives the start screen for the plain address and for unknown names', () => {
    const start = q({ period: 'this season' })
    expect(searchToQuery('', start)).toBe(start)
    expect(searchToQuery('?utm_source=x', start)).toBe(start)
  })

  it('builds on the factory defaults, not the start screen, when the address says something', () => {
    const start = q({ period: 'this season', stat: 'points' })
    expect(searchToQuery('?mode=player', start)).toEqual(DEFAULT_QUERY)
    expect(searchToQuery('?player=Luka+Doncic', start)).toEqual(q({ player: 'Luka Doncic' }))
  })

  it('ignores values that are not real choices', () => {
    const got = searchToQuery('?mode=coach&view=x&stat=dunks&quarter=q9&court=moon&opponent=Sonics&team=Sonics&rest=x&result=x&period=x&lastN=900&player=Ja+Morant')
    expect(got).toEqual(q({ player: 'Ja Morant' }))
  })

  it('accepts the league as a team, and a "last N" the box would accept', () => {
    expect(searchToQuery('?mode=leaders&team=NBA&lastN=7')).toEqual(q({ mode: 'leaders', team: 'NBA', lastN: '7' }))
    expect(searchToQuery('?lastN=07').lastN).toBe('')
  })

  it('cuts a typed name that is far too long', () => {
    expect(searchToQuery(`?player=${'x'.repeat(500)}`).player).toHaveLength(80)
  })

  it('round-trips every screen, names with accents and symbols included', () => {
    const screens = [
      q({ player: "De'Aaron Fox", vsPlayer: 'Nikola Jokić', without: ['Shai Gilgeous-Alexander'], opponent: ['Trail Blazers'] }),
      q({ mode: 'leaders', team: '76ers', stat: 'three pointers made', quarter: 'in the 2nd half', result: 'in losses' }),
      q({ view: 'gamelog', player: 'A&B=C?D #1', lastN: '82', rest: 'on the second night of a back to back', court: 'on the road' }),
      DEFAULT_QUERY,
    ]
    for (const screen of screens) expect(searchToQuery(queryToSearch(screen))).toEqual(screen)
    const start = q({ view: 'gamelog' })
    for (const screen of screens) expect(searchToQuery(queryToSearch(screen, start), start)).toEqual(screen)
  })
})

describe('best game in the address', () => {
  it('round-trips view=best', () => {
    const best = q({ view: 'best', player: 'LeBron James', stat: 'points' })
    expect(queryToSearch(best)).toBe('?view=best&player=LeBron+James&stat=points')
    expect(searchToQuery('?view=best&player=LeBron+James&stat=points')).toEqual(best)
  })
})

describe('season highs in the address', () => {
  it('round-trips view=season', () => {
    const season = q({ view: 'season', player: 'Lakers', period: 'last season' })
    expect(searchToQuery(queryToSearch(season))).toEqual(season)
  })
})

describe('SM-23: boxes with several names', () => {
  it('writes each name, and reads them back in order', () => {
    const query = q({ player: 'Anthony Davis', without: ['Luka Doncic', 'Kyrie Irving'], opponent: ['Celtics', 'Knicks'], withPlayer: ['Klay Thompson'] })
    const search = queryToSearch(query)
    expect(search).toBe('?player=Anthony+Davis&opponent=Celtics&opponent=Knicks&with=Klay+Thompson&without=Luka+Doncic&without=Kyrie+Irving')
    expect(searchToQuery(search)).toEqual(query)
  })

  it('old one-name links keep working', () => {
    expect(searchToQuery('?player=Draymond+Green&without=Stephen+Curry&opponent=Lakers&with=Jimmy+Butler')).toMatchObject({
      without: ['Stephen Curry'],
      opponent: ['Lakers'],
      withPlayer: ['Jimmy Butler'],
    })
  })

  it('reads comma-separated names, drops repeats, non-teams and a 4th name', () => {
    expect(searchToQuery('?without=Luka Doncic,Kyrie Irving&without=luka doncic,Klay Thompson,P.J. Washington').without).toEqual([
      'Luka Doncic',
      'Kyrie Irving',
      'Klay Thompson',
    ])
    expect(searchToQuery('?opponent=Celtics,Bananas,Knicks').opponent).toEqual(['Celtics', 'Knicks'])
  })
})
