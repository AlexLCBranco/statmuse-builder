import { describe, expect, it } from 'vitest'

import { LEAGUE } from './options'
import { DEFAULT_QUERY, type QueryState } from './query'
import { RADAR_NBA, radarNbaSiteLink } from './radarnba'
import type { SitePlayer } from './sites'

const q = (changes: Partial<QueryState>): QueryState => ({ ...DEFAULT_QUERY, ...changes })
const NOBODY: SitePlayer = { name: null, bio: null }

describe('radarNbaSiteLink (SM-38)', () => {
  it('a player: the front page, never an address with his name in it', () => {
    const link = radarNbaSiteLink(q({ player: 'victor wembanyama' }), { name: 'Victor Wembanyama', bio: null })!
    expect(link).toEqual({
      site: 'radarnba',
      name: 'Radar NBA',
      what: 'Live stat tracker',
      href: 'https://radarnba.vercel.app/',
      tip: 'Opens Radar NBA. Pick the player there.',
    })
    expect(link.href).toBe(RADAR_NBA)
  })

  it('a team, the league, a name not on a roster, or nothing: no button', () => {
    expect(radarNbaSiteLink(q({ player: 'warriors' }), NOBODY)).toBeNull()
    expect(radarNbaSiteLink(q({ mode: 'leaders', team: 'Nets' }), NOBODY)).toBeNull()
    expect(radarNbaSiteLink(q({ mode: 'leaders', team: LEAGUE }), NOBODY)).toBeNull()
    expect(radarNbaSiteLink(q({ player: 'Michael Jordan' }), NOBODY)).toBeNull()
    expect(radarNbaSiteLink(DEFAULT_QUERY, NOBODY)).toBeNull()
  })
})
