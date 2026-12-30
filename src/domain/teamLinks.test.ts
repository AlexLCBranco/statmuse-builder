import { describe, expect, it } from 'vitest'

import { TEAMS } from './options'
import { teamLinks } from './teamLinks'

const hrefs = (team: string) => teamLinks(team).map((link) => link.href)

describe('teamLinks', () => {
  it('has the four addresses, also for teams the sites write their own way', () => {
    expect(teamLinks('Warriors').map((link) => link.text)).toEqual(['Payroll & cap', 'Draft picks', 'Depth chart', 'Trades'])
    expect(hrefs('Warriors')).toEqual([
      'https://www.salaryswish.com/teams/warriors',
      'https://www.prosportstransactions.com/basketball/DraftTrades/Future/Warriors.htm',
      'https://www.espn.com/nba/team/depth/_/name/gs',
      'https://www.salaryswish.com/trades/warriors',
    ])
    expect(hrefs('76ers')).toEqual([
      'https://www.salaryswish.com/teams/sixers',
      'https://www.prosportstransactions.com/basketball/DraftTrades/Future/76ers.htm',
      'https://www.espn.com/nba/team/depth/_/name/phi',
      'https://www.salaryswish.com/trades/sixers',
    ])
    expect(hrefs('Trail Blazers')).toEqual([
      'https://www.salaryswish.com/teams/trailblazers',
      'https://www.prosportstransactions.com/basketball/DraftTrades/Future/Blazers.htm',
      'https://www.espn.com/nba/team/depth/_/name/por',
      'https://www.salaryswish.com/trades/trailblazers',
    ])
  })
  it('has them for all 30 teams, and for nothing else', () => {
    expect(TEAMS.every((team) => teamLinks(team).length === 4)).toBe(true)
    expect(teamLinks('NBA')).toEqual([])
  })
})
