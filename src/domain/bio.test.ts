import { describe, expect, it } from 'vitest'

import { ageOn, bioAgeYear, bioDetails, bioParts, bioPlayer, bioSalary, bioTeam, collegeUrl, draftStatsUrl, draftUrl, longMoney, seasonLabel, shortMoney, syncedDetail, withSalaries, yearWord, yearsLabel, yearsLeft, type Bio, type BioFit } from './bio'
import { logoUrl } from './face'
import { BIOS } from './data/bios'
import { PLAYERS } from './data/players'
import { SALARIES, SALARIES_SEASON } from './data/salaries'
import { DEFAULT_QUERY, type QueryState } from './query'

const q = (changes: Partial<QueryState>): QueryState => ({ ...DEFAULT_QUERY, ...changes })
const line = (bio: Bio) => bioParts(bio).map((part) => part.text).join(' · ')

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
const EMBIID: Bio = {
  from: { city: 'Yaounde', country: 'Cameroon' },
  draft: { year: 2014, round: 1, pick: 3, team: 'PHI', teamName: 'Philadelphia 76ers' },
  colleges: [{ id: '2305', name: 'Kansas', seasons: [{ year: 2014, games: 28, points: 11.2, rebounds: 8.1, assists: 1.4 }] }],
}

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

describe('the short line', () => {
  it('drafted, foreign, no US college', () => {
    expect(line(WEMBANYAMA)).toBe('Draft 2023, pick 1 (SAS) · No US college · France')
    const [draft, college, home] = bioParts(WEMBANYAMA)
    expect(draft).toMatchObject({ href: draftUrl(2023), linkLabel: 'See every pick of the 2023 draft on ESPN' })
    expect(college!.href).toBeUndefined()
    expect(home!.href).toBeUndefined()
  })

  it('second round names the round; US-born shows city and state', () => {
    expect(line(BRUNSON)).toBe('Draft 2018, round 2, pick 33 (DAL) · Villanova 2015-18 · New Brunswick, NJ')
    expect(bioParts(BRUNSON)[1]).toMatchObject({ href: collegeUrl('222', 2018), linkLabel: 'See the Villanova team of 2017-18' })
  })

  it('undrafted, two colleges: the last school on the line', () => {
    expect(line(REAVES)).toBe('Not drafted · Oklahoma 2019-21 · Newark, AR')
    expect(bioParts(REAVES)[0]!.href).toBeUndefined()
  })

  it('foreign with a US college: the country, and the college link', () => {
    expect(line(EMBIID)).toBe('Draft 2014, pick 3 (PHI) · Kansas 2013-14 · Cameroon')
  })

  it('leaves out what the source does not have', () => {
    expect(line({ draft: { year: 2021, round: 1, pick: 6 } })).toBe('Draft 2021, pick 6 · No US college')
    expect(line({ colleges: [{ id: '1', name: 'Duke', seasons: [] }] })).toBe('Not drafted · Duke')
    expect(bioParts({ colleges: [{ id: '1', name: 'Duke', seasons: [] }] })[1]!.href).toBeUndefined()
    expect(line({ from: { state: 'ON', country: 'Canada', city: 'Toronto' } })).toBe('Not drafted · No US college · Canada')
  })
})

describe('the full details', () => {
  it('spells out the draft, with the team by name', () => {
    expect(bioDetails(WEMBANYAMA)).toEqual([
      {
        label: 'Draft',
        text: '2023: round 1, pick 1, by the San Antonio Spurs.',
        href: draftUrl(2023),
        linkText: 'Every pick of the 2023 draft',
        small: { href: draftStatsUrl(2023), text: 'career stats of this class', title: 'Basketball-Reference: every player picked in 2023, with his numbers over his whole NBA career.' },
      },
      { label: 'College', text: 'He did not play for a US college.' },
      { label: 'From', text: 'Paris, France.' },
    ])
  })

  it('lists every college season with its numbers and its own link', () => {
    const details = bioDetails(REAVES)
    expect(details.map((d) => d.text)).toEqual([
      'No team picked him in the draft. He signed with a team afterwards.',
      'Wichita State, 2016-17.',
      'Wichita State, 2017-18.',
      'Oklahoma, 2019-20.',
      'Oklahoma, 2020-21: 18.3 points, 5.5 rebounds, 4.6 assists a game.',
      'Newark, AR.',
    ])
    expect(details[4]).toMatchObject({ href: collegeUrl('201', 2021), linkText: 'His teammates that season' })
    expect(bioDetails(BRUNSON)[3]!.text).toBe('Villanova, 2017-18: 18.9 points, 3.1 rebounds, 4.0 assists a game.')
  })
})

describe('how old the data is (SM-47)', () => {
  it('the last row of the box says the day of the last update', () => {
    expect(syncedDetail('2026-12-29')).toEqual({ label: 'Updated', text: 'Data from 29 Dec. The app looks for new data once a day.' })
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
      // Every record makes a line without an empty piece.
      for (const part of bioParts(bio)) expect(part.text.trim(), name).not.toBe('')
    }
  })

  it('knows Victor Wembanyama: first pick of 2023 by the Spurs, no US college, from France', () => {
    expect(line(BIOS['Victor Wembanyama']!)).toBe('Draft 2023, pick 1 (SAS) · No US college · France')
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
    expect(bioDetails(bio, 2027).at(-1)).toEqual({ label: 'Pay', text: 'He is paid $16,868,245 this season (2026-27). His deal ends after the 2026-27 season (per ESPN).' })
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
    expect(bioDetails(bio, 2027).map((d) => d.label)).not.toContain('Pay')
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

  it('the details list his age and NBA year first', () => {
    const details = bioDetails({ ...WEMBANYAMA, born: '2004-01-04', experience: 3 }, 2027, '2026-12-17')
    expect(details.slice(0, 2)).toEqual([
      { label: 'Age', text: 'Born January 4, 2004: he is 22.' },
      { label: 'NBA', text: 'This is his 4th NBA season; his first was 2023-24.' },
    ])
    expect(bioDetails(WEMBANYAMA, 2027, '2026-12-17')[0]!.label).toBe('Draft')
  })
})

describe('fitting the line on one line (SM-26)', () => {
  const at = (bio: Bio, fit: BioFit) => bioParts(bio, fit).map((part) => part.text).join(' · ')
  const wemby: Bio = { ...WEMBANYAMA, team: 'SAS' }

  it('step 1: the drafting team goes only when it is his team now', () => {
    expect(at(wemby, 0)).toBe('Draft 2023, pick 1 (SAS) · No US college · France')
    expect(at(wemby, 1)).toBe('Draft 2023, pick 1 · No US college · France')
    expect(at({ ...BRUNSON, team: 'NYK' }, 1)).toBe('Draft 2018, round 2, pick 33 (DAL) · Villanova 2015-18 · New Brunswick, NJ')
  })

  it('step 2: "No US college" goes, a real college stays', () => {
    expect(at(wemby, 2)).toBe('Draft 2023, pick 1 · France')
    expect(at({ ...BRUNSON, team: 'NYK' }, 2)).toBe('Draft 2018, round 2, pick 33 (DAL) · Villanova 2015-18 · New Brunswick, NJ')
  })

  it('step 3: the college moves into the details; the details keep it all', () => {
    expect(at({ ...EMBIID, team: 'PHI' }, 3)).toBe('Draft 2014, pick 3 · Cameroon')
    expect(bioDetails({ ...EMBIID, team: 'PHI' }).some((d) => d.text.startsWith('Kansas, 2013-14'))).toBe(true)
  })

  it('a missing field leaves no empty piece, so no double dot', () => {
    expect(at({ from: { country: 'France' } }, 0)).toBe('Not drafted · No US college · France')
    expect(at({ from: { country: 'France' } }, 3)).toBe('Not drafted · France')
    for (const fit of [0, 1, 2, 3] as const) for (const part of bioParts(REAVES, fit)) expect(part.text).not.toBe('')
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
