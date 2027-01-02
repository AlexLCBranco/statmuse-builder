import { describe, expect, it } from 'vitest'

import { NBA_IDS } from './data/nbaIds'
import { PLAYERS } from './data/players'
import { databallrSiteLinks } from './databallr'
import { DEFAULT_QUERY, type QueryState } from './query'
import { siteHover } from './sites'

const q = (changes: Partial<QueryState>): QueryState => ({ ...DEFAULT_QUERY, ...changes })
const links = (name: string, nba?: number) => databallrSiteLinks(q({ player: name }), { name, bio: { nba } })

describe('databallr (SM-53)', () => {
  it('a player: his dashboard and his last games, the words in the hover', () => {
    expect(links('Jalen Brunson', NBA_IDS['Jalen Brunson']).map((link) => [link.name, link.href, siteHover(link)])).toEqual([
      ['databallr', 'https://databallr.com/dashboard/jalen-brunson/1628973', 'Percentiles against his peers'],
      ['databallr · last games', 'https://databallr.com/last-games/1628973/jalen-brunson', 'Last 5 against his season'],
    ])
    expect(links("De'Aaron Fox", 1628368)[1]!.href).toBe('https://databallr.com/last-games/1628368/deaaron-fox')
    expect(links('Jaren Jackson Jr.', 1628991)[0]!.href).toBe('https://databallr.com/dashboard/jaren-jackson-jr/1628991')
  })

  it('a player whose NBA id we do not know: the tools, and the hover says to pick him', () => {
    expect(links('AK Okereke').map((link) => [link.href, siteHover(link)])).toEqual([
      ['https://databallr.com/dashboard', 'Percentiles against his peers\nPick the player there.'],
      ['https://databallr.com/last-games', 'Last 5 against his season\nPick the player there.'],
    ])
  })

  it('a team, the league, a name on no roster, nothing: no button', () => {
    const nobody = { name: null, bio: null }
    for (const query of [q({ player: 'warriors' }), q({ mode: 'leaders', team: 'Nets' }), q({ mode: 'leaders', team: 'NBA' }), q({ player: 'Michael Jordan' }), DEFAULT_QUERY])
      expect(databallrSiteLinks(query, nobody)).toEqual([])
  })

  it('the synced ids: nearly every roster player, and no id twice', () => {
    expect(PLAYERS.filter((name) => NBA_IDS[name]).length).toBeGreaterThan(PLAYERS.length * 0.9)
    expect(new Set(Object.values(NBA_IDS)).size).toBe(Object.keys(NBA_IDS).length)
    expect(NBA_IDS['Victor Wembanyama']).toBe(1641705)
  })
})
