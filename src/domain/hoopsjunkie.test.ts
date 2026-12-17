import { describe, expect, it } from 'vitest'

import { HOOPS_JUNKIE, hoopsJunkieSiteLink } from './hoopsjunkie'
import { LEAGUE } from './options'
import { DEFAULT_QUERY, type QueryState } from './query'
import type { SitePlayer } from './sites'

const q = (changes: Partial<QueryState>): QueryState => ({ ...DEFAULT_QUERY, ...changes })
const NOBODY: SitePlayer = { name: null, bio: null }
const link = (query: QueryState, player: SitePlayer = NOBODY) => {
  const l = hoopsJunkieSiteLink(query, player)
  return l && `${l.name} · ${l.what} -> ${l.href}`
}

describe('hoopsJunkieSiteLink (SM-28)', () => {
  it("a roster player: his own page, accents and dots dropped", () => {
    const wemby = { name: 'Victor Wembanyama', bio: null }
    expect(link(q({ player: 'victor wembanyama' }), wemby)).toBe(`Hoops Junkie · On/off, news -> ${HOOPS_JUNKIE}/player/victor-wembanyama`)
    expect(link(q({ player: 'Nikola Jokic' }), { name: 'Nikola Jokić', bio: null })).toBe(`Hoops Junkie · On/off, news -> ${HOOPS_JUNKIE}/player/nikola-jokic`)
    expect(link(q({ player: 'Jaren Jackson Jr.' }), { name: 'Jaren Jackson Jr.', bio: null })).toBe(`Hoops Junkie · On/off, news -> ${HOOPS_JUNKIE}/player/jaren-jackson-jr`)
    // The same page in the game-by-game view.
    expect(link(q({ player: 'Victor Wembanyama', view: 'gamelog' }), wemby)).toBe(`Hoops Junkie · On/off, news -> ${HOOPS_JUNKIE}/player/victor-wembanyama`)
  })

  it('a team, in the Player box or in Team leaders: the team page, code in lowercase', () => {
    expect(link(q({ player: 'warriors' }))).toBe(`Hoops Junkie · Lineups, pay -> ${HOOPS_JUNKIE}/team/gsw`)
    expect(link(q({ mode: 'leaders', team: 'Nets' }))).toBe(`Hoops Junkie · Lineups, pay -> ${HOOPS_JUNKIE}/team/bkn`)
  })

  it("the league, or a name with no page we know: today's games", () => {
    expect(link(q({ mode: 'leaders', team: LEAGUE }))).toBe(`Hoops Junkie · Today's games -> ${HOOPS_JUNKIE}/`)
    const jordan = hoopsJunkieSiteLink(q({ player: 'Michael Jordan' }), NOBODY)!
    expect(jordan.href).toBe(`${HOOPS_JUNKIE}/`)
    expect(jordan.tip).toBe("Hoops Junkie has no page we know for Michael Jordan, so this opens today's games.")
  })

  it('nothing to link: no button', () => {
    expect(hoopsJunkieSiteLink(DEFAULT_QUERY, NOBODY)).toBeNull()
    expect(hoopsJunkieSiteLink(q({ player: '   ' }), NOBODY)).toBeNull()
    // Team leaders before a team is picked.
    expect(hoopsJunkieSiteLink(q({ mode: 'leaders', team: '' }), NOBODY)).toBeNull()
  })

  it('every link opens in a new tab-ready https address and the hover names the site first', () => {
    for (const l of [
      hoopsJunkieSiteLink(q({ player: 'Victor Wembanyama' }), { name: 'Victor Wembanyama', bio: null }),
      hoopsJunkieSiteLink(q({ player: 'Celtics' }), NOBODY),
      hoopsJunkieSiteLink(q({ mode: 'leaders', team: LEAGUE }), NOBODY),
    ]) {
      expect(l!.href).toMatch(/^https:\/\/hoopsjunkie\.io\//)
      expect(l!.tip).toMatch(/^Hoops Junkie/)
    }
  })
})
