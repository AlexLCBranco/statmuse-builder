import { describe, expect, it } from 'vitest'

import { LEAGUE } from './options'
import { DEFAULT_QUERY, type QueryState } from './query'
import { SALARY_SWISH_PAGES } from './data/salaryswish'
import { PLAYERS } from './data/players'
import { contractUrl, SALARY_SWISH, salarySwishSiteLink, salarySwishSlug } from './salaryswish'
import type { SitePlayer } from './sites'

const q = (changes: Partial<QueryState>): QueryState => ({ ...DEFAULT_QUERY, ...changes })
const NOBODY: SitePlayer = { name: null, bio: null }

describe('salarySwishSlug (SM-29)', () => {
  it('first-last, accents and dots dropped; "Jr." joins the last name, III keeps its dash', () => {
    expect(salarySwishSlug('Victor Wembanyama')).toBe('victor-wembanyama')
    expect(salarySwishSlug('Nikola Jokić')).toBe('nikola-jokic')
    expect(salarySwishSlug('Jaren Jackson Jr.')).toBe('jaren-jacksonjr')
    expect(salarySwishSlug('Michael Porter Jr.')).toBe('michael-porterjr')
    expect(salarySwishSlug('Trey Murphy III')).toBe('trey-murphy-iii')
  })
})

describe('contractUrl (SM-43)', () => {
  it('his page by the usual rule, or where the site really has it', () => {
    expect(contractUrl('Draymond Green')).toBe(`${SALARY_SWISH}/players/draymond-green`)
    // The usual rule gave "Player not found" for these (2026-12-30).
    expect(contractUrl('Shai Gilgeous-Alexander')).toBe(`${SALARY_SWISH}/players/shai-gilgeousalexander`)
    expect(contractUrl('Craig Porter Jr.')).toBe(`${SALARY_SWISH}/players/craig-porter-jr`)
    expect(contractUrl('Bub Carrington')).toBe(`${SALARY_SWISH}/players/carlton-carrington`)
  })

  it('the synced list: roster players only, plain addresses', () => {
    for (const [name, slug] of Object.entries(SALARY_SWISH_PAGES)) {
      expect(PLAYERS, name).toContain(name)
      if (slug !== null) expect(slug, name).toMatch(/^[a-z0-9-]+$/)
    }
  })
})

describe('salarySwishSiteLink (SM-29)', () => {
  it("a roster player: his career pay page, in a new tab's https address", () => {
    const l = salarySwishSiteLink(q({ player: 'victor wembanyama' }), { name: 'Victor Wembanyama', bio: null })!
    expect(`${l.name} · ${l.what} -> ${l.href}`).toBe(`Salary Swish · Pay -> ${SALARY_SWISH}/players/victor-wembanyama`)
    expect(l.tip).toMatch(/^Salary Swish: what Victor Wembanyama is paid\./)
    // The same page in the game-by-game view.
    expect(salarySwishSiteLink(q({ player: 'Victor Wembanyama', view: 'gamelog' }), { name: 'Victor Wembanyama', bio: null })!.href).toBe(l.href)
  })

  it('no button for a team, the league, a name not on a roster, or nothing picked', () => {
    expect(salarySwishSiteLink(q({ player: 'warriors' }), NOBODY)).toBeNull()
    expect(salarySwishSiteLink(q({ mode: 'leaders', team: 'Nets' }), NOBODY)).toBeNull()
    expect(salarySwishSiteLink(q({ mode: 'leaders', team: LEAGUE }), NOBODY)).toBeNull()
    expect(salarySwishSiteLink(q({ player: 'Michael Jordan' }), NOBODY)).toBeNull()
    expect(salarySwishSiteLink(DEFAULT_QUERY, NOBODY)).toBeNull()
  })
})
