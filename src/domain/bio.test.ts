import { describe, expect, it } from 'vitest'

import { ageOn, bioAgeYear, bioPlayer, bioRows, bioSalary, bioTeam, collegeUrl, draftStatsUrl, draftUrl, longMoney, seasonLabel, shortMoney, syncedRow, withSalaries, yearWord, yearsLabel, yearsLeft, type Bio, type BioRow } from './bio'
import { logoUrl } from './face'
import { BIOS } from './data/bios'
import { PLAYERS } from './data/players'
import { SALARIES, SALARIES_SEASON } from './data/salaries'
import { DEFAULT_QUERY, type QueryState } from './query'
import type { SeasonStats } from './season'
import { STINTS } from './data/stints'

const q = (changes: Partial<QueryState>): QueryState => ({ ...DEFAULT_QUERY, ...changes })

// The four kinds the spec names, as ESPN gives them.
const WEMBANYAMA: Bio = { from: { city: 'Paris', country: 'France' }, draft: { year: 2023, round: 1, pick: 1, team: 'SAS', teamName: 'San Antonio Spurs' } }
const BRUNSON: Bio = {
  from: { city: 'New Brunswick', state: 'NJ', country: 'USA' },
  draft: { year: 2018, round: 2, pick: 33, team: 'DAL', teamName: 'Dallas Mavericks' },
  colleges: [{ id: '222', name: 'Villanova', seasons: [{ year: 2016, games: 40, points: 9.6, rebounds: 1.8, assists: 2.5 }, { year: 2017 }, { year: 2018, games: 40, points: 18.9, rebounds: 3.1, assists: 4 }] }],
}
const REAVES: Bio = {
  from: { city: 'Newark', state: 'AR', country: 'USA' },
  colleges: [
    { id: '2724', name: 'Wichita State', seasons: [{ year: 2017 }, { year: 2018 }] },
    { id: '201', name: 'Oklahoma', seasons: [{ year: 2020 }, { year: 2021, games: 25, points: 18.3, rebounds: 5.5, assists: 4.6 }] },
  ],
}

/** A row as it reads: "2023 · round 1, pick 1 · SAS every pick ↗ career stats ↗". */
const words = (row: BioRow) => row.parts.map((part) => (typeof part === 'string' ? part : `${part.text} ↗`.trim())).join(' ')
const rowsOf = (bio: Bio, stats: SeasonStats | 'none' | null = null, name = 'Somebody'): Record<string, string> =>
  Object.fromEntries(bioRows(bio, { name, season: 2027, today: '2027-01-01', stats }).map((row) => [row.key, words(row)]))

describe('bioPlayer', () => {
  it('is the roster player in the Player box, however it is typed', () => {
    expect(bioPlayer(q({ player: 'lebron james' }), PLAYERS)).toBe('LeBron James')
    expect(bioPlayer(q({ player: '  Shai  Gilgeous Alexander ' }), PLAYERS)).toBe('Shai Gilgeous-Alexander')
    expect(bioPlayer(q({ player: 'LeBron James', view: 'gamelog' }), PLAYERS)).toBe('LeBron James')
  })

  it('is null for a half-typed or unknown name, a team, an empty box and Team leaders', () => {
    expect(bioPlayer(q({ player: 'LeBron Jam' }), PLAYERS)).toBeNull()
    expect(bioPlayer(q({ player: 'Michael Jordan' }), PLAYERS)).toBeNull()
    expect(bioPlayer(q({ player: 'Lakers' }), PLAYERS)).toBeNull()
    expect(bioPlayer(DEFAULT_QUERY, PLAYERS)).toBeNull()
    expect(bioPlayer(q({ mode: 'leaders', player: 'LeBron James', team: 'Lakers' }), PLAYERS)).toBeNull()
  })
})

describe('season and years labels', () => {
  it('names a season by both its years', () => {
    expect(seasonLabel(2017)).toBe('2016-17')
    expect(seasonLabel(2000)).toBe('1999-00')
  })

  it('joins seasons in a row and lists them when there is a gap', () => {
    expect(yearsLabel([])).toBe('')
    expect(yearsLabel([{ year: 2017 }])).toBe('2016-17')
    expect(yearsLabel([{ year: 2016 }, { year: 2017 }, { year: 2018 }])).toBe('2015-18')
    expect(yearsLabel([{ year: 2017 }, { year: 2019 }])).toBe('2016-17, 2018-19')
  })
})

describe('links', () => {
  it('opens the whole draft of the year, and the college team of the season', () => {
    expect(draftUrl(2023)).toBe('https://www.espn.com/nba/draft/rounds/_/season/2023')
    expect(draftStatsUrl(2023)).toBe('https://www.basketball-reference.com/draft/NBA_2023.html')
    expect(collegeUrl('96', 2017)).toBe('https://www.espn.com/mens-college-basketball/team/stats/_/id/96/season/2017')
  })

  it('has no college link for a season before ESPN has pages', () => {
    expect(collegeUrl('96', 2002)).toBeNull()
  })
})

describe("the player's box, one short line per row (SM-52)", () => {
  // The player of the owner's picture (note 19 of 2027-01-01), as the data had him that day.
  const DONCIC: Bio = {
    from: { city: 'Ljubljana', country: 'Slovenia' },
    born: '1999-02-28',
    experience: 8,
    team: 'LAL',
    draft: { year: 2018, round: 1, pick: 3, team: 'ATL', teamName: 'Atlanta Hawks' },
    salary: { pay: 49_500_000, lastSeason: 2029 },
    stints: [
      { team: 'Dallas Mavericks', code: 'DAL', from: 2019, to: 2024 },
      { team: 'Los Angeles Lakers', code: 'LAL', from: 2025, to: 2027, how: { by: 'trade', date: '2025-02-02' } },
    ],
  }
  const STATS: SeasonStats = { games: 27, minutes: '35.9', points: '36.1', rebounds: '6.4', assists: '8.0', fieldGoals: '46.0', threes: '36.2', freeThrows: '84.0' }

  it('a drafted player: the lines the owner chose, in their order', () => {
    expect(rowsOf(DONCIC, STATS)).toEqual({
      shooting: '46.0 FG · 36.2 3P · 84.0 FT',
      age: '27 · born 28 Feb 1999',
      nba: '9th season · since 2018-19',
      draft: '2018 · round 1, pick 3 · ATL every pick ↗ career stats ↗',
      teams: 'DAL 2018-24 → LAL 2025- (traded Feb 2025) ↗',
      from: 'Ljubljana, Slovenia · no US college',
      pay: '$49.5M this season · deal ends 2028-29',
    })
    expect(Object.keys(rowsOf(DONCIC, STATS))).toEqual(['shooting', 'age', 'nba', 'draft', 'teams', 'from', 'pay'])
  })

  it('the hover says each line in whole sentences', () => {
    const title = Object.fromEntries(bioRows(DONCIC, { name: 'Luka Doncic', season: 2027, today: '2027-01-01', stats: STATS }).map((row) => [row.key, row.title]))
    expect(title.shooting).toMatch(/46\.0% of all his shots \(FG\)/)
    expect(title.age).toBe('Born February 28, 1999: he is 27.')
    expect(title.nba).toBe('This is his 9th NBA season; his first was 2018-19.')
    expect(title.draft).toBe('2018: round 1, pick 3, by the Atlanta Hawks.')
    expect(title.teams).toBe('Dallas Mavericks, 2018-19 to 2023-24.\nLos Angeles Lakers, 2024-25 to now: traded there in February 2025.')
  })

  it('an undrafted player with two colleges: the last one, and the hover has them all', () => {
    const rows = bioRows({ ...REAVES, experience: 0 }, { name: 'Austin Reaves', season: 2027, today: '2027-01-01', stats: 'none' })
    expect(rows.map((row) => [row.key, words(row)])).toEqual([
      ['shooting', 'No games yet this season'],
      ['nba', '1st season · since 2026-27'],
      ['draft', 'Not drafted'],
      ['teams', 'No NBA games yet ↗'],
      ['from', 'Newark, AR · Oklahoma 2019-21 ↗ (2nd college)'],
    ])
    expect(rows.at(-1)!.parts[1]).toMatchObject({ href: collegeUrl('201', 2021), title: 'His teammates at Oklahoma in 2020-21, on ESPN.' })
    expect(rows.at(-1)!.title).toBe('Wichita State, 2016-17.\nWichita State, 2017-18.\nOklahoma, 2019-20.\nOklahoma, 2020-21: 18.3 points, 5.5 rebounds, 4.6 assists a game.')
  })

  it('a player with seven teams: every one on the line, the last one with how he got there', () => {
    const codes = ['MIN', 'CHI', 'ATL', 'POR', 'UTA', 'LAC', 'DEN']
    const stints = codes.map((code, i) => ({ team: code, code, from: 2020 + i, to: 2020 + i, how: { by: 'signing' as const, date: `${2019 + i}-07-06` } }))
    expect(rowsOf({ team: 'DEN', stints: stints.map((s, i) => (i === 6 ? { ...s, to: 2027 } : s)) }).teams).toBe(
      'MIN 2019-20 → CHI 2020-21 → ATL 2021-22 → POR 2022-23 → UTA 2023-24 → LAC 2024-25 → DEN 2025- (signed Jul 2025) ↗',
    )
  })

  it('leaves out what the source does not have', () => {
    expect(rowsOf({ draft: { year: 2021, round: 1, pick: 6 } })).toEqual({ draft: '2021 · round 1, pick 6 every pick ↗ career stats ↗', teams: 'No NBA games yet ↗', from: 'no US college' })
    expect(rowsOf({ colleges: [{ id: '1', name: 'Duke', seasons: [] }] }).from).toBe('Duke')
    // He has not tried a shot.
    expect(rowsOf({}, { games: 1 })).not.toHaveProperty('shooting')
  })

  it('SM-33: the teams near his hometown follow, by name', () => {
    const fox = rowsOf({ from: { city: 'Houston', state: 'TX', country: 'USA' }, home: { lat: 29.76, lon: -95.37 } }, null, "De'Aaron Fox")
    expect(fox.from).toBe('Houston, TX · no US college · vs Rockets ↗')
  })

  it('the real players: one line for each of them but the Teams row', () => {
    // No arrow or dot at a row's edge, whatever the data has.
    for (const [name, bio] of Object.entries(BIOS)) expect(rowsOf({ ...bio, stints: STINTS[name] }, null, name).teams, name).toMatch(/^([A-Z]{3} \d{4}|No NBA games yet)/)
  })
})

describe('how old the data is (SM-47)', () => {
  it('the last row of the box says the day of the last update', () => {
    expect(syncedRow('2026-12-29')).toEqual({ key: 'data', label: '', parts: ['Data from 29 Dec'], title: 'The app looks for new data once a day.' })
  })
})

describe('the synced data', () => {
  it('has a record for every roster player, in the shape the app reads', () => {
    for (const name of PLAYERS) expect(BIOS[name], name).toBeDefined()
    for (const [name, bio] of Object.entries(BIOS)) {
      if (bio.draft) expect(bio.draft.year >= 1995 && bio.draft.round >= 1 && bio.draft.pick >= 1, name).toBe(true)
      for (const college of bio.colleges ?? []) {
        expect(college.name && college.id, name).toBeTruthy()
        for (const season of college.seasons) expect(season.year, name).toBeGreaterThan(1995)
      }
      // Every record makes a box without an empty row.
      for (const row of bioRows(bio, { name, season: 2027, today: '2027-01-01', stats: null })) expect(words(row), name).not.toMatch(/^\s|^$|undefined|NaN|· ·/)
    }
  })

  it('knows Victor Wembanyama: first pick of 2023 by the Spurs, no US college, from France', () => {
    expect(BIOS['Victor Wembanyama']).toMatchObject({ draft: { year: 2023, pick: 1, team: 'SAS' }, from: { country: 'France' } })
    expect(BIOS['Victor Wembanyama']!.colleges).toBeUndefined()
  })
})

describe('his team now, at the start of the line (SM-24)', () => {
  it('a player with a team: its code, its name for Team leaders, and its logo', () => {
    expect(bioTeam({ ...WEMBANYAMA, team: 'SAS' })).toEqual({ code: 'SAS', name: 'Spurs', logo: logoUrl('Spurs') })
    expect(bioTeam({ team: 'GSW' })).toMatchObject({ code: 'GSW', name: 'Warriors' })
  })

  it('no team (or a code that is not one of the 30): nothing', () => {
    expect(bioTeam(WEMBANYAMA)).toBeNull()
    expect(bioTeam({ team: 'XYZ' })).toBeNull()
  })

  it('every synced team code is one of the 30 teams', () => {
    for (const [name, bio] of Object.entries(BIOS)) if (bio.team) expect(bioTeam(bio), name).not.toBeNull()
  })

  it('knows Victor Wembanyama plays for the Spurs', () => {
    expect(bioTeam(BIOS['Victor Wembanyama']!)).toMatchObject({ code: 'SAS', name: 'Spurs' })
  })
})

describe('his pay this season, on the line (SM-24)', () => {
  it('short money on the line, the whole number in words in the hover', () => {
    expect(shortMoney(16_868_245)).toBe('$16.9M')
    expect(shortMoney(25_000_000)).toBe('$25M')
    expect(shortMoney(62_587_158)).toBe('$62.6M')
    expect(shortMoney(850_000)).toBe('$850K')
    expect(longMoney(16_868_245)).toBe('$16,868,245')
  })

  it('a player with a team and a salary: both, and the pay in the details', () => {
    const bio: Bio = { ...WEMBANYAMA, team: 'SAS', salary: { pay: 16_868_245, lastSeason: 2027 } }
    expect(bioTeam(bio)).toMatchObject({ code: 'SAS' })
    expect(bioSalary(bio, 2027)).toEqual({
      text: '$16.9M',
      years: 'last year',
      title: 'He is paid $16,868,245 this season (2026-27). His deal ends after the 2026-27 season (per ESPN).',
    })
    expect(rowsOf(bio).pay).toBe('$16.9M this season · deal ends 2026-27')
    expect(rowsOf({ salary: { pay: 2_000_000 } }).pay).toBe('$2M this season')
  })

  it('SM-43: the years left after this season, in words; nothing when the last season is not known', () => {
    expect(yearsLeft(2027, 2027)).toBe('last year')
    expect(yearsLeft(2028, 2027)).toBe('1 more yr')
    expect(yearsLeft(2030, 2027)).toBe('3 more yrs')
    expect(yearsLeft(undefined, 2027)).toBeUndefined()
    // Old data: a deal that is already over says nothing.
    expect(yearsLeft(2026, 2027)).toBeUndefined()
    expect(bioSalary({ salary: { pay: 2_000_000, lastSeason: 2030 } }, 2027)).toMatchObject({ text: '$2M', years: '3 more yrs' })
    expect(bioSalary({ salary: { pay: 2_000_000 } }, 2027)).not.toHaveProperty('years')
  })

  it('no end season known: the hover only gives the pay', () => {
    expect(bioSalary({ salary: { pay: 2_000_000 } }, 2027)?.title).toBe('He is paid $2,000,000 this season (2026-27).')
  })

  it('a team but no salary: the team only, no "$0" and no pay line', () => {
    const bio: Bio = { ...WEMBANYAMA, team: 'SAS' }
    expect(bioTeam(bio)).not.toBeNull()
    expect(bioSalary(bio, 2027)).toBeNull()
    expect(bioSalary({ salary: { pay: 0 } }, 2027)).toBeNull()
    expect(rowsOf(bio)).not.toHaveProperty('pay')
  })

  it('neither team nor salary: nothing for either', () => {
    expect(bioTeam(WEMBANYAMA)).toBeNull()
    expect(bioSalary(WEMBANYAMA, 2027)).toBeNull()
  })

  it('adds each salary to its player, and leaves the others as they were', () => {
    const merged = withSalaries({ A: WEMBANYAMA, B: BRUNSON }, { A: { pay: 5 } })
    expect(merged.A).toEqual({ ...WEMBANYAMA, salary: { pay: 5 } })
    expect(merged.B).toBe(BRUNSON)
  })

  it('the synced data: real players, real amounts, this season', () => {
    expect(SALARIES_SEASON).toBe(2027)
    for (const [name, salary] of Object.entries(SALARIES)) {
      expect(BIOS[name], name).toBeDefined()
      expect(salary.pay, name).toBeGreaterThan(500_000)
      if (salary.lastSeason) expect(salary.lastSeason, name).toBeGreaterThanOrEqual(SALARIES_SEASON)
    }
    // ESPN's numbers the owner approved (2026-12-16).
    expect(SALARIES['Victor Wembanyama']?.pay).toBe(16_868_245)
    expect(SALARIES['Stephen Curry']?.pay).toBe(62_587_158)
  })
})

describe('age and NBA year (SM-26)', () => {
  it('names his NBA year from the seasons he played before this one', () => {
    expect([0, 1, 2, 3, 10, 20].map(yearWord)).toEqual(['Rookie', '2nd year', '3rd year', '4th year', '11th year', '21st year'])
    expect(yearWord(11)).toBe('12th year')
    expect(yearWord(12)).toBe('13th year')
    expect(yearWord(21)).toBe('22nd year')
    expect(yearWord(undefined)).toBeNull()
    expect(yearWord(-1)).toBeNull()
  })

  it('his age in whole years: the day before, on and after his birthday', () => {
    expect(ageOn('2004-01-04', '2027-01-03')).toBe(22)
    expect(ageOn('2004-01-04', '2027-01-04')).toBe(23)
    expect(ageOn('2004-01-04', '2027-01-05')).toBe(23)
    expect(ageOn('2004-01-04', '2026-12-17')).toBe(22)
    expect(ageOn(undefined, '2026-12-17')).toBeNull()
    expect(ageOn('soon', '2026-12-17')).toBeNull()
  })

  it('one pair with one hover: his birth date and his first season', () => {
    const wemby: Bio = { ...WEMBANYAMA, born: '2004-01-04', experience: 3 }
    expect(bioAgeYear(wemby, '2026-12-17', 2027)).toEqual({
      age: '22',
      born: 'born 4 Jan 2004',
      year: '4th year',
      ageText: 'Born January 4, 2004: he is 22.',
      yearText: 'This is his 4th NBA season; his first was 2023-24.',
      title: 'Born January 4, 2004: he is 22. This is his 4th NBA season; his first was 2023-24.',
    })
    // ESPN's first season wins over counting back (he missed one in between).
    expect(bioAgeYear({ experience: 9, debut: 2017 }, '2026-12-17', 2027)?.yearText).toBe('This is his 10th NBA season; his first was 2016-17.')
    expect(bioAgeYear({ experience: 0 }, '2026-12-17', 2027)).toEqual({ year: 'Rookie', yearText: 'This is his first NBA season (2026-27).', title: 'This is his first NBA season (2026-27).' })
  })

  it('no birth date: no age; no count: no year; neither: nothing', () => {
    expect(bioAgeYear({ experience: 1 }, '2026-12-17', 2027)?.age).toBeUndefined()
    expect(bioAgeYear({ born: '2000-07-06' }, '2026-12-17', 2027)).toMatchObject({ age: '26' })
    expect(bioAgeYear({ born: '2000-07-06' }, '2026-12-17', 2027)?.year).toBeUndefined()
    expect(bioAgeYear(WEMBANYAMA, '2026-12-17', 2027)).toBeNull()
  })

})

describe('the synced age and NBA year (SM-26)', () => {
  it('real dates and counts, as ESPN gives them', () => {
    let born = 0
    for (const [name, bio] of Object.entries(BIOS)) {
      if (bio.born) {
        born++
        expect(ageOn(bio.born, '2026-12-17'), name).toBeGreaterThanOrEqual(17)
      }
      if (bio.experience !== undefined) expect(bio.experience >= 0 && bio.experience < 30, name).toBe(true)
    }
    expect(born).toBeGreaterThan(500)
    const wemby = BIOS['Victor Wembanyama']!
    expect([wemby.born, yearWord(wemby.experience)]).toEqual(['2004-01-04', '4th year'])
    expect(yearWord(BIOS['AJ Dybantsa']!.experience)).toBe('Rookie')
    expect(yearWord(BIOS['Cooper Flagg']!.experience)).toBe('2nd year')
    expect(yearWord(BIOS['LeBron James']!.experience)).toBe('24th year')
  })
})

describe('the birthday on the line (SM-41)', () => {
  const born = (date?: string, today = '2026-12-28') => bioAgeYear({ ...(date && { born: date }), experience: 0 }, today, 2027)

  it('is short, and says so on the day', () => {
    expect(born('2006-03-12')).toMatchObject({ age: '20', born: 'born 12 Mar 2006' })
    expect(born('2006-03-12', '2027-03-12')).toMatchObject({ age: '21', born: 'born 12 Mar 2006, birthday today' })
    expect(born('2006-03-12', '2027-03-13')?.born).toBe('born 12 Mar 2006')
  })

  it('is left out with no birth date', () => {
    expect(born()).toEqual({ year: 'Rookie', yearText: 'This is his first NBA season (2026-27).', title: 'This is his first NBA season (2026-27).' })
  })
})
