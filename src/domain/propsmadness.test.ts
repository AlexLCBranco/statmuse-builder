import { describe, expect, it } from 'vitest'

import { LEAGUE } from './options'
import { propsMadnessSiteLink, propsMadnessSlug } from './propsmadness'
import { DEFAULT_QUERY, type QueryState } from './query'
import type { SitePlayer } from './sites'

const q = (changes: Partial<QueryState>): QueryState => ({ ...DEFAULT_QUERY, ...changes })
const NOBODY: SitePlayer = { name: null, bio: null }
const BOARD = 'https://propsmadness.com/nba/props'
const forPlayer = (name: string) => propsMadnessSiteLink(q({ player: name }), { name, bio: null })!

describe('propsMadnessSiteLink (SM-39)', () => {
  it('the addresses seen on its board (2026-12-24), from the names', () => {
    for (const [name, slug] of [
      ['Shai Gilgeous-Alexander', 'shai-gilgeous-alexander'],
      ['Jared McCain', 'jared-mccain'],
      ['Aday Mara', 'aday-mara'],
      ['Jonathan Kuminga', 'jonathan-kuminga'],
      ['Jaden McDaniels', 'jaden-mcdaniels'],
      ['LaMelo Ball', 'lamelo-ball'],
    ] as const) {
      expect(forPlayer(name).href).toBe(`https://propsmadness.com/nba/players/${slug}`)
      expect(forPlayer(name).tip).toContain(`${name}'s page`)
    }
    expect(`${forPlayer('Aday Mara').name} · ${forPlayer('Aday Mara').what}`).toBe('PropsMadness · Props research')
  })

  it('a kind of name not seen there (accent, apostrophe, dot, suffix): the board, never an invented address', () => {
    for (const name of ['Nikola Jokić', "De'Aaron Fox", 'P.J. Washington', 'Jaren Jackson Jr.', 'Trey Murphy III', 'Gary Payton II']) {
      expect(propsMadnessSlug(name), name).toBeNull()
      expect(forPlayer(name).href, name).toBe(BOARD)
      expect(forPlayer(name).tip).toBe(`We don't know the PropsMadness page for ${name}: this opens tonight's board. Look for the name there.`)
    }
  })

  it('a team or the league: the board, and the hover says why', () => {
    for (const query of [q({ player: 'warriors' }), q({ mode: 'leaders', team: 'Nets' }), q({ mode: 'leaders', team: LEAGUE })]) {
      const link = propsMadnessSiteLink(query, NOBODY)!
      expect(link.href).toBe(BOARD)
      expect(link.tip).toBe("PropsMadness has no team pages: this opens tonight's board.")
    }
  })

  it('a name not on a roster: the board; nothing picked: no button', () => {
    expect(propsMadnessSiteLink(q({ player: 'Michael Jordan' }), NOBODY)!.href).toBe(BOARD)
    expect(propsMadnessSiteLink(DEFAULT_QUERY, NOBODY)).toBeNull()
    expect(propsMadnessSiteLink(q({ mode: 'leaders', team: '' }), NOBODY)).toBeNull()
  })
})
