import { describe, expect, it } from 'vitest'

import type { Bio } from './bio'
import { BIOS } from './data/bios'
import { STAT_OPTIONS, TEAMS } from './options'
import { DEFAULT_QUERY, type QueryState } from './query'
import { TEAM_TRICODES } from './rotations'
import { movesLink } from './transactions'
import {
  bbrefTeamCode,
  espnLeagueUrl,
  espnTeamCode,
  NBA_TEAM_IDS,
  nbaPassingUrl,
  playoffSeason,
  previousSeason,
  seasonEndYear,
  siteHover,
  siteLinks,
  type SitePlayer,
} from './sites'

const q = (changes: Partial<QueryState>): QueryState => ({ ...DEFAULT_QUERY, ...changes })
const SEASON = '2026-27'
const NOBODY: SitePlayer = { name: null, bio: null }
const LEBRON: Bio = { espn: '1966', crafted: 'lebron-james', team: 'LAL' }
/** Every link but Transactions, which is the same one everywhere and has its own test (SM-54). */
const hrefs = (query: QueryState, player: SitePlayer = NOBODY) =>
  siteLinks(query, player, SEASON).filter((link) => link.site !== 'transactions').map((link) => `${link.name} · ${link.what} -> ${link.href}`)

describe('siteLinks', () => {
  it('has nothing to link while there is no subject', () => {
    expect(siteLinks(DEFAULT_QUERY, NOBODY, SEASON)).toEqual([])
    expect(siteLinks(q({ mode: 'leaders' }), NOBODY, SEASON)).toEqual([])
  })

  it('a roster player, Averages: his splits, his career, his shot chart', () => {
    expect(hrefs(q({ player: 'lebron james', result: 'in wins' }), { name: 'LeBron James', bio: LEBRON })).toEqual([
      'Basketball-Reference · Whole career -> https://www.basketball-reference.com/search/search.fcgi?search=LeBron+James',
      'ESPN · Home, away, wins -> https://www.espn.com/nba/player/splits/_/id/1966',
      'CraftedNBA · Shot chart -> https://craftednba.com/players/lebron-james',
      'NBA.com · Potential assists -> https://www.nba.com/stats/players/passing?TeamID=1610612747&Outcome=W',
      'Trades · Every trade and signing -> https://www.basketball-reference.com/search/search.fcgi?search=LeBron+James',
    ])
  })

  it('SM-51: the hover starts with the few words the button no longer shows', () => {
    const [career] = siteLinks(q({ player: 'LeBron James' }), { name: 'LeBron James', bio: LEBRON }, SEASON)
    expect(siteHover(career!)).toBe("Whole career\nBasketball-Reference: LeBron James's whole career on one page: every season, the playoffs, awards and the deeper numbers.")
  })

  it('SM-44: Trades opens the same page as the link in the details; only for a roster player', () => {
    const trades = (query: QueryState, player: SitePlayer = NOBODY) => siteLinks(query, player, SEASON).find((l) => l.site === 'trades')
    const harden = trades(q({ player: 'James Harden' }), { name: 'James Harden', bio: { bbref: 'hardeja01' } })!
    expect(harden.href).toBe('https://www.basketball-reference.com/players/h/hardeja01.html#all_transactions')
    expect(harden.href).toBe(movesLink('James Harden', 'hardeja01').href)
    // No page of his known: the search, as in the details.
    expect(trades(q({ player: 'Michael Ajayi' }), { name: 'Michael Ajayi', bio: {} })!.href).toBe(movesLink('Michael Ajayi', undefined).href)
    expect(trades(q({ player: 'warriors' }))).toBeUndefined()
    expect(trades(q({ mode: 'leaders', team: 'Nets' }))).toBeUndefined()
    expect(trades(q({ mode: 'leaders', team: 'NBA' }))).toBeUndefined()
    expect(trades(q({ player: 'Michael Jordan' }))).toBeUndefined()
  })

  it('SM-54: Transactions is the same page for a player, a team and the league, after Trades when there is one', () => {
    const last = (query: QueryState, player: SitePlayer = NOBODY) => siteLinks(query, player, SEASON).at(-1)!
    const lebron = siteLinks(q({ player: 'LeBron James' }), { name: 'LeBron James', bio: LEBRON }, SEASON)
    expect(lebron.slice(-2).map((l) => l.site)).toEqual(['trades', 'transactions'])
    for (const link of [lebron.at(-1)!, last(q({ player: 'Michael Jordan' })), last(q({ player: 'warriors' })), last(q({ mode: 'leaders', team: 'Nets' })), last(q({ mode: 'leaders', team: 'NBA' }))]) {
      expect(link.href).toBe('https://spotrac.com/nba/transactions')
      expect(link.name).toBe('Transactions')
      expect(siteHover(link)).toBe('Trades and signings that are done, whole league')
    }
  })

  it('Game by game: ESPN opens his game log instead', () => {
    expect(hrefs(q({ player: 'LeBron James', view: 'gamelog' }), { name: 'LeBron James', bio: LEBRON })[1]).toBe(
      'ESPN · Every game -> https://www.espn.com/nba/player/gamelog/_/id/1966',
    )
  })

  it('while his record loads: the same three buttons, ESPN as a search, CraftedNBA not yet a link', () => {
    const links = siteLinks(q({ player: 'LeBron James' }), { name: 'LeBron James', bio: null }, SEASON)
    expect(links.map((l) => l.site)).toEqual(['bbref', 'espn', 'crafted', 'nba', 'trades', 'transactions'])
    expect(links[1]!.href).toBe('https://www.espn.com/search/_/q/LeBron%20James')
    // Its final words already, so nothing moves when the record lands (SM-44).
    expect(links[1]!.what).toBe('Home, away, wins')
    expect(siteLinks(q({ player: 'LeBron James', view: 'gamelog' }), { name: 'LeBron James', bio: null }, SEASON)[1]!.what).toBe('Every game')
    expect(links[2]!.href).toBeNull()
    expect(links[3]!.href).toBeNull()
    expect(links[3]!.tip).toContain("LeBron James' team's")
  })

  it('a roster player CraftedNBA has no page for: the button says so and goes nowhere', () => {
    const crafted = siteLinks(q({ player: 'Nate Bittle' }), { name: 'Nate Bittle', bio: { espn: '1' } }, SEASON)[2]!
    expect(crafted.href).toBeNull()
    expect(crafted.tip).toBe('CraftedNBA has no page for Nate Bittle yet.')
  })

  it('a typed name that is not on a roster: searches, and no CraftedNBA', () => {
    expect(hrefs(q({ player: ' Michael Jordan ' }))).toEqual([
      'Basketball-Reference · Whole career -> https://www.basketball-reference.com/search/search.fcgi?search=Michael+Jordan',
      'ESPN · Search -> https://www.espn.com/search/_/q/Michael%20Jordan',
    ])
    expect(hrefs(q({ player: "De'Aaron Fox" }))[0]).toContain("search=De'Aaron+Fox")
  })

  it('a team, in Team leaders or in the Player box: the team pages, each site spelling it its own way', () => {
    const celtics = [
      'ESPN · Whole team -> https://www.espn.com/nba/team/stats/_/name/bos',
      'Basketball-Reference · Team season -> https://www.basketball-reference.com/teams/BOS/2027.html',
      'NBA.com · Potential assists -> https://www.nba.com/stats/players/passing?TeamID=1610612738',
    ]
    expect(hrefs(q({ mode: 'leaders', team: 'Celtics' }))).toEqual(celtics)
    expect(hrefs(q({ player: 'celtics' }))).toEqual(celtics)
    expect(hrefs(q({ mode: 'leaders', team: 'Warriors' }))[0]).toContain('/name/gs')
    expect(hrefs(q({ mode: 'leaders', team: 'Nets' }))[1]).toContain('/teams/BRK/2027.html')
  })

  it('the league: the table sorted by the chosen stat, and the leaders page', () => {
    expect(hrefs(q({ mode: 'leaders', team: 'NBA', stat: 'assists' }))).toEqual([
      'ESPN · Whole league -> https://www.espn.com/nba/stats/player/_/table/offensive/sort/avgAssists/dir/desc',
      'Basketball-Reference · League leaders -> https://www.basketball-reference.com/leagues/NBA_2027_leaders.html',
      'NBA.com · Potential assists -> https://www.nba.com/stats/players/passing',
    ])
    // "All stats" is not a leaders stat: leaders mode falls back to points.
    expect(hrefs(q({ mode: 'leaders', team: 'NBA', stat: 'stats' }))[0]).toContain('/sort/avgPoints/')
  })

  it('every link has a name, a few words on what opens, and a hover that says more', () => {
    const all = [
      ...siteLinks(q({ player: 'LeBron James' }), { name: 'LeBron James', bio: LEBRON }, SEASON),
      ...siteLinks(q({ player: 'LeBron James', view: 'gamelog' }), { name: 'LeBron James', bio: LEBRON }, SEASON),
      ...siteLinks(q({ mode: 'leaders', team: 'Celtics' }), NOBODY, SEASON),
      ...siteLinks(q({ mode: 'leaders', team: 'NBA' }), NOBODY, SEASON),
    ]
    for (const link of all.filter((l) => l.site !== 'transactions')) {
      expect(link.name && link.what && link.tip.startsWith(link.site === 'trades' ? 'Basketball-Reference' : link.name)).toBeTruthy()
      expect(link.href).toMatch(/^https:\/\/(www\.espn\.com|www\.basketball-reference\.com|craftednba\.com|www\.nba\.com)\//)
    }
  })
})

describe('addresses', () => {
  it('knows the six teams ESPN and the three Basketball-Reference spell differently', () => {
    expect(['GSW', 'NOP', 'NYK', 'SAS', 'UTA', 'WAS', 'BOS'].map(espnTeamCode)).toEqual(['gs', 'no', 'ny', 'sa', 'utah', 'wsh', 'bos'])
    expect(['BKN', 'CHA', 'PHX', 'BOS'].map(bbrefTeamCode)).toEqual(['BRK', 'CHO', 'PHO', 'BOS'])
    // Every team gets both.
    for (const team of TEAMS) expect(siteLinks(q({ mode: 'leaders', team }), NOBODY, SEASON), team).toHaveLength(4)
    expect(Object.keys(TEAM_TRICODES)).toHaveLength(30)
  })

  it('sorts the league table by every stat chip, most first', () => {
    const seen = new Set<string>()
    for (const option of STAT_OPTIONS) {
      if (option.value === 'stats') continue
      const url = espnLeagueUrl(option.value)
      expect(url, option.label).toMatch(/\/table\/(offensive|defensive|general)\/sort\/avg[A-Za-z]+\/dir\/desc$/)
      seen.add(url)
    }
    // Each stat has its own column.
    expect(seen.size).toBe(STAT_OPTIONS.length - 1)
    expect(espnLeagueUrl('made up')).toBe(espnLeagueUrl('points'))
  })

  it('names a season by the year it ends', () => {
    expect(seasonEndYear('2026-27')).toBe(2027)
    expect(seasonEndYear('1999-00')).toBe(2000)
  })
})

describe('NBA.com potential assists (SM-8)', () => {
  const TODAY = '2026-12-01'
  const url = (changes: Partial<QueryState>, team: string | null = 'SAC', today = TODAY) =>
    nbaPassingUrl(q({ player: 'Domantas Sabonis', ...changes }), team, SEASON, today).replace('https://www.nba.com/stats/players/passing', '')

  it('a player: his team table; the league: the plain page', () => {
    expect(url({})).toBe('?TeamID=1610612758')
    expect(url({}, null)).toBe('')
  })

  it('passes on every filter NBA.com understands', () => {
    expect(url({ view: 'gamelog' })).toBe('?TeamID=1610612758&PerMode=Totals')
    expect(url({ period: 'last 10 games' })).toBe('?TeamID=1610612758&LastNGames=10')
    expect(url({ period: 'this season', lastN: '7' })).toBe('?TeamID=1610612758&LastNGames=7')
    expect(url({ period: 'last season' })).toBe('?TeamID=1610612758&Season=2025-26')
    expect(url({ opponent: ['Lakers'] })).toBe('?TeamID=1610612758&OpponentTeamID=1610612747')
    expect(url({ court: 'at home', result: 'in wins' })).toBe('?TeamID=1610612758&Location=Home&Outcome=W')
    expect(url({ court: 'on the road', result: 'in losses' })).toBe('?TeamID=1610612758&Location=Road&Outcome=L')
  })

  it('the playoffs: last season\'s until this season\'s start in mid-April', () => {
    expect(url({ period: 'in the playoffs' })).toBe('?TeamID=1610612758&Season=2025-26&SeasonType=Playoffs')
    expect(url({ period: 'in the playoffs' }, 'SAC', '2027-05-02')).toBe('?TeamID=1610612758&Season=2026-27&SeasonType=Playoffs')
    expect(playoffSeason('2026-27', '2027-04-14')).toBe('2025-26')
    expect(playoffSeason('2026-27', '2027-04-15')).toBe('2026-27')
    expect(previousSeason('2000-01')).toBe('1999-00')
  })

  it('leaves out what NBA.com cannot pick, and says so in the hover', () => {
    const query = { quarter: 'in the 4th quarter', rest: 'on the second night of a back to back', withPlayer: ['DeMar DeRozan'], without: ['Zach LaVine'], vsPlayer: 'LeBron James', period: 'career' }
    expect(url(query)).toBe('?TeamID=1610612758')
    const link = siteLinks(q({ player: 'Domantas Sabonis', ...query }), { name: 'Domantas Sabonis', bio: { espn: '1', team: 'SAC' } }, SEASON, TODAY).find((l) => l.site === 'nba')!
    expect(link.tip).toBe(
      'NBA.com: how the Kings players pass, with potential assists. A potential assist is a pass to a teammate who shoots right away, made or missed. ' +
        "Find Domantas Sabonis on the list. NBA.com can't pick the 4th quarter, games against LeBron James, games with DeMar DeRozan, games without Zach LaVine, back-to-backs, a whole career, so it shows all games for that.",
    )
  })

  it('SM-36: in Team leaders it says With and Without are left out; the league has neither', () => {
    const tip = (team: string) =>
      siteLinks(q({ mode: 'leaders', team, withPlayer: ['Ja Morant'], without: ['Ty Jerome'] }), NOBODY, SEASON, TODAY).find((l) => l.site === 'nba')!.tip
    expect(tip('Grizzlies')).toContain("NBA.com can't pick games with Ja Morant, games without Ty Jerome")
    expect(tip('NBA')).not.toContain('Morant')
  })

  it('a player not on a roster gets no NBA.com button', () => {
    expect(siteLinks(q({ player: 'Michael Jordan' }), NOBODY, SEASON).map((l) => l.site)).not.toContain('nba')
  })

  it('has an id for every team', () => {
    expect(Object.keys(NBA_TEAM_IDS).sort()).toEqual(Object.values(TEAM_TRICODES).sort())
    expect(new Set(Object.values(NBA_TEAM_IDS)).size).toBe(30)
  })
})

describe('the synced data', () => {
  it('has an ESPN id for every roster player, and a CraftedNBA page for nearly all', () => {
    const bios = Object.values(BIOS)
    expect(bios.every((bio) => /^\d+$/.test(bio.espn ?? ''))).toBe(true)
    expect(bios.filter((bio) => bio.crafted).length / bios.length).toBeGreaterThan(0.9)
    for (const bio of bios) if (bio.crafted) expect(bio.crafted).toMatch(/^[a-z0-9.'-]+$/)
    // Every player's team, as NBA.com knows it (SM-8).
    for (const bio of bios) expect(NBA_TEAM_IDS[bio.team ?? '']).toBeDefined()
  })
})

describe('SM-23: several names in a box', () => {
  const TODAY = '2026-12-01'
  const sabonis = { name: 'Domantas Sabonis', bio: { espn: '1', team: 'SAC' } } as SitePlayer
  const nba = (changes: Partial<QueryState>) => siteLinks(q({ player: 'Domantas Sabonis', ...changes }), sabonis, SEASON, TODAY).find((l) => l.site === 'nba')!

  it('NBA.com takes the first opponent, and its tooltip says so', () => {
    const link = nba({ opponent: ['Lakers', 'Celtics'] })
    expect(link.href).toBe('https://www.nba.com/stats/players/passing?TeamID=1610612758&OpponentTeamID=1610612747')
    expect(link.tip).toContain('NBA.com takes one team at a time, so it shows games against the Lakers only.')
    expect(nba({ opponent: ['Lakers'] }).tip).not.toContain('one team at a time')
  })

  it('names every teammate it cannot pick', () => {
    expect(nba({ without: ['Zach LaVine', 'DeMar DeRozan'] }).tip).toContain('games without Zach LaVine and DeMar DeRozan')
  })
})
