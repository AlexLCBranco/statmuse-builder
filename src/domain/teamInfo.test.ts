import { describe, expect, it } from 'vitest'

import { TEAM_INFO } from './data/teamInfo'
import { TEAM_PEOPLE } from './data/teamPeople'
import { TEAMS } from './options'
import { DEFAULT_QUERY } from './query'
import { lineTeam, streakText, teamDetails, teamParts, type TeamInfo } from './teamInfo'
import { readArena, readStandings } from './teamInfoSync'

const WARRIORS: TeamInfo = {
  wins: 18,
  losses: 13,
  place: 6,
  conference: 'West',
  home: '11-4',
  away: '7-9',
  lastTen: '6-4',
  streak: 2,
  coach: 'Steve Kerr',
  arena: { name: 'Chase Center', city: 'San Francisco, CA' },
}
const PEOPLE = { owner: 'Joe Lacob', manager: 'Mike Dunleavy Jr.' }

describe('lineTeam', () => {
  it('is the team of Team leaders, or one typed in the Player box', () => {
    expect(lineTeam({ ...DEFAULT_QUERY, mode: 'leaders', team: 'Warriors' })).toBe('Warriors')
    expect(lineTeam({ ...DEFAULT_QUERY, player: 'warriors' })).toBe('Warriors')
  })
  it('is nothing for the league, a player or an empty box', () => {
    expect(lineTeam({ ...DEFAULT_QUERY, mode: 'leaders', team: 'NBA' })).toBeNull()
    expect(lineTeam({ ...DEFAULT_QUERY, player: 'Stephen Curry' })).toBeNull()
    expect(lineTeam(DEFAULT_QUERY)).toBeNull()
  })
})

describe('teamParts', () => {
  it('says the record, the place and the coach, each with its hover', () => {
    const parts = teamParts('Warriors', WARRIORS, PEOPLE, '2026-12-30')
    expect(parts.map((p) => p.text)).toEqual(['GSW', '18-13 · 6th West', 'Coach Steve Kerr'])
    expect(parts.map((p) => p.title)).toEqual([
      'The Warriors play at home in Chase Center, in San Francisco, CA.',
      'The Warriors won 18 games and lost 13. They are 6th of the 15 teams in the West. At home: won 11, lost 4. Away: won 7, lost 9. Last 10 games: won 6, lost 4. Won the last 2 games in a row.',
      'Steve Kerr is the head coach. Owner: Joe Lacob (checked 30 Dec 2026). Manager: Mike Dunleavy Jr., the general manager: picks the players (checked 30 Dec 2026).',
    ])
  })
  it('leaves out what is not known: no coach, no people, no arena', () => {
    const bare: TeamInfo = { wins: 1, losses: 0, place: 1, conference: 'East' }
    expect(teamParts('Bulls', bare, undefined, '2026-12-30')).toEqual([
      { key: 'team', text: 'CHI', title: 'The Bulls' },
      { key: 'record', text: '1-0 · 1st East', title: 'The Bulls won 1 game and lost 0. They are 1st of the 15 teams in the East.' },
    ])
    expect(teamDetails('Bulls', bare, undefined, '2026-12-30', '2026-12-30').map((d) => d.label)).toEqual(['Record'])
  })
})

describe('teamDetails', () => {
  it('has every number in whole words', () => {
    expect(teamDetails('Warriors', WARRIORS, PEOPLE, '2026-12-30', '2026-12-29').map((d) => `${d.label}: ${d.text}`)).toEqual([
      'Record: The Warriors won 18 games and lost 13. They are 6th of the 15 teams in the West. Counted on 29 Dec 2026.',
      'Home: Won 11, lost 4.',
      'Away: Won 7, lost 9.',
      'Last 10: Won 6, lost 4.',
      'Now: Won the last 2 games in a row.',
      'Coach: Steve Kerr.',
      'Owner: Joe Lacob (checked 30 Dec 2026).',
      'Manager: Mike Dunleavy Jr., the general manager: picks the players (checked 30 Dec 2026).',
      'Arena: The Warriors play at home in Chase Center, in San Francisco, CA.',
    ])
  })
  it('says a streak of one as one game', () => {
    expect([1, -1, -4].map(streakText)).toEqual(['Won the last game', 'Lost the last game', 'Lost the last 4 games in a row'])
  })
})

describe('the data', () => {
  it('has all 30 teams, spelled as the Team box spells them', () => {
    expect(Object.keys(TEAM_INFO).sort()).toEqual([...TEAMS].sort())
    expect(Object.keys(TEAM_PEOPLE).sort()).toEqual([...TEAMS].sort())
  })
})

describe('reading ESPN', () => {
  const entry = (n: number, conference: string) => ({
    team: { id: `${conference}${n}`, name: `${conference} ${n}` },
    stats: [
      { name: 'wins', value: 30 - n },
      { name: 'losses', value: n },
      { name: 'playoffSeed', value: n },
      { name: 'streak', value: -2 },
      { type: 'home', summary: '9-1' },
      { type: 'road', summary: '8-2' },
      { type: 'lasttengames', summary: '7-3' },
    ],
  })
  const conference = (abbreviation: string) => ({ abbreviation, standings: { entries: Array.from({ length: 15 }, (_, i) => entry(i + 1, abbreviation)) } })

  it('reads the record, the place and the streak', () => {
    const teams = readStandings({ children: [conference('East'), conference('West')] })
    expect(teams).toHaveLength(30)
    expect(teams[15]).toEqual({ id: 'West1', name: 'West 1', wins: 29, losses: 1, place: 1, conference: 'West', home: '9-1', away: '8-2', lastTen: '7-3', streak: -2 })
  })
  it('refuses half an answer, or places out of order', () => {
    expect(() => readStandings({ children: [conference('East')] })).toThrow('15 teams, not 30')
    const mixed = conference('East')
    mixed.standings.entries[0]!.stats[0]!.value = 1
    expect(() => readStandings({ children: [mixed, conference('West')] })).toThrow('not 15 teams in order')
  })
  it('takes the arena of most home games, not one abroad or a visit', () => {
    const game = (fullName: string, home: string, neutralSite = false) => ({
      competitions: [{ neutralSite, venue: { fullName, address: { city: 'Houston', state: 'TX' } }, competitors: [{ homeAway: 'home', team: { id: home } }] }],
    })
    const events = [game('Accor Arena', '10', true), game('Elsewhere', '10'), game('Toyota Center (Houston)', '10'), game('Toyota Center (Houston)', '10'), ...Array(5).fill(game('Away Arena', '3'))]
    expect(readArena({ events }, '10')).toEqual({ name: 'Toyota Center', city: 'Houston, TX' })
    expect(readArena({}, '10')).toBeNull()
  })
})
