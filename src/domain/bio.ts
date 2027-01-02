import { isLeaders } from './availability'
import { logoUrl } from './face'
import { normalizeName } from './playerSearch'
import { nearTeams, placeKey, type Spot } from './hometown'
import { buildQuestion, DEFAULT_QUERY, type QueryState } from './query'
import { TEAM_TRICODES } from './rotations'
import { statmuseUrl } from './slug'
import { NO_GAMES, seasonText, shootingText, type SeasonStats } from './season'
import { stintText, teamsText, type Stint } from './teams'
import { movesLink } from './transactions'

/**
 * A player's background (SM-4), on his card and in its box: where he was picked in the draft, his US
 * college seasons and where he is from. The data comes from ESPN (see
 * `data/bios.ts`); this file only says who gets a card and how it reads.
 * A field the source does not have is left out, never guessed.
 */

/** One college season; `year` is the year it ended (2017 = 2016-17). */
export interface BioSeason {
  year: number
  games?: number
  points?: number
  rebounds?: number
  assists?: number
}

export interface BioCollege {
  /** ESPN's id of the college team, for the link to that season's team. */
  id: string
  name: string
  /** Oldest first. Empty when only the school's name is known. */
  seasons: BioSeason[]
}

export interface Bio {
  from?: { city?: string; state?: string; country?: string }
  /** Missing: he was not drafted. `pick` counts from the first pick of round 1. */
  draft?: { year: number; round: number; pick: number; team?: string; teamName?: string }
  /** US colleges in the order he played for them. Missing: none. */
  colleges?: BioCollege[]
  /** His id on ESPN, for links to his pages there (SM-5). */
  espn?: string
  /** His page's name on CraftedNBA; missing: the site has no page for him (SM-5). */
  crafted?: string
  /** His team now, as the NBA writes it ("SAC"), for the NBA.com team table (SM-8). */
  team?: string
  /** His pay this season (SM-24); missing: the source has none for this season. */
  salary?: Salary
  /** His birth date, "2004-01-04" (SM-26); the age is worked out on the day. */
  born?: string
  /** NBA seasons he played before this one, as ESPN counts them (SM-26): 0 is a rookie. Missing: ESPN has none. */
  experience?: number
  /** The season of his first NBA game (2024 is 2023-24), when ESPN has it (SM-26). */
  debut?: number
  /** SM-31: every NBA team he played for, oldest first, from `data/stints.ts`. Missing: no NBA games yet. */
  stints?: readonly Stint[]
  /** SM-33: where his hometown is on the map, from `data/places.ts`. Missing: outside the US and Canada, or not found. */
  home?: Spot
  /** SM-32: his Basketball-Reference id ('vanvlfr01'), from `data/bbref.ts`. Missing: not found there. */
  bbref?: string
  /** SM-53: his NBA.com id, from `data/nbaIds.ts`. Missing: not found there. */
  nba?: number
}

/** One player's pay this season, from `data/salaries.ts` (SM-24). */
export interface Salary {
  /** In US dollars. */
  pay: number
  /** The last season of his contract (2030 is 2029-30); missing: not known. */
  lastSeason?: number
}

/** Each player's record with his pay this season added, for the players who have one. */
export function withSalaries(
  bios: Readonly<Record<string, Bio>>,
  salaries: Readonly<Record<string, Salary>>,
): Readonly<Record<string, Bio>> {
  return Object.fromEntries(
    Object.entries(bios).map(([name, bio]) => [name, salaries[name] ? { ...bio, salary: salaries[name] } : bio]),
  )
}

/** Each player's record with his NBA teams added (SM-31), for the players who have some. */
export function withStints(
  bios: Readonly<Record<string, Bio>>,
  stints: Readonly<Record<string, readonly Stint[]>>,
): Readonly<Record<string, Bio>> {
  return Object.fromEntries(
    Object.entries(bios).map(([name, bio]) => [name, stints[name]?.length ? { ...bio, stints: stints[name] } : bio]),
  )
}

/** Each player's record with his Basketball-Reference id added (SM-32), for the players who have one. */
export function withBbref(bios: Readonly<Record<string, Bio>>, ids: Readonly<Record<string, string>>): Readonly<Record<string, Bio>> {
  return Object.fromEntries(Object.entries(bios).map(([name, bio]) => [name, ids[name] ? { ...bio, bbref: ids[name] } : bio]))
}

/** Each player's record with his NBA.com id added (SM-53), for the players who have one. */
export function withNbaIds(bios: Readonly<Record<string, Bio>>, ids: Readonly<Record<string, number>>): Readonly<Record<string, Bio>> {
  return Object.fromEntries(Object.entries(bios).map(([name, bio]) => [name, ids[name] ? { ...bio, nba: ids[name] } : bio]))
}

/** Each player's record with his hometown's spot on the map added (SM-33), for the places that have one. */
export function withPlaces(bios: Readonly<Record<string, Bio>>, places: Readonly<Record<string, Spot>>): Readonly<Record<string, Bio>> {
  return Object.fromEntries(
    Object.entries(bios).map(([name, bio]) => {
      const key = placeKey(bio.from)
      const home = key ? places[key] : undefined
      return [name, home ? { ...bio, home } : bio]
    }),
  )
}

/** A link in one of the box's rows. */
export interface BioLink {
  /** What it says; '' shows only the arrow, and the hover names it. */
  text: string
  href: string
  /** Its hover: what opens, in whole words. */
  title: string
  /** SM-49: less important than the one before it. */
  small?: boolean
  /** SM-33: his stats against a team near his hometown. */
  home?: boolean
}

/**
 * One link per NBA team within 100 km of his hometown, nearest first; none
 * when the hometown is not on the map (outside the US and Canada, or not
 * found). The question is built the way the builder builds it: his name,
 * "stats", "vs" the team. His own team is not left out.
 */
export function hometownLinks(name: string, bio: Bio): BioLink[] {
  if (!bio.home) return []
  return nearTeams(bio.home).map((team, i) => {
    const question = buildQuestion({ ...DEFAULT_QUERY, player: name, opponent: [team] })
    return { text: i === 0 ? `vs ${team}` : team, href: statmuseUrl(question), title: `His stats vs the ${team}. Ask StatMuse: ${question}`, home: true }
  })
}

/** Short money: "$16.9M", "$25M", "$850K". */
export function shortMoney(dollars: number): string {
  if (dollars >= 1_000_000) return `$${Number((dollars / 1_000_000).toFixed(1))}M`
  return `$${Math.round(dollars / 1_000)}K`
}

/** Long money: "$16,868,245". */
export function longMoney(dollars: number): string {
  return `$${Math.round(dollars).toLocaleString('en-US')}`
}

/** His pay on the line (SM-24): short, with the whole story in its hover. */
export interface BioSalary {
  /** "$16.9M" */
  text: string
  /** SM-43: the years left after this season: "2 more yrs", "1 more yr", "last year"; missing: not known. */
  years?: string
  /** "He is paid $16,868,245 this season (2026-27). His deal ends after the 2026-27 season (per ESPN)." */
  title: string
}

/**
 * The years left on his deal after this season (SM-43), or undefined when
 * its last season is not known (or is already over).
 */
export function yearsLeft(lastSeason: number | undefined, season: number): string | undefined {
  if (!lastSeason || lastSeason < season) return undefined
  const left = lastSeason - season
  if (left === 0) return 'last year'
  return left === 1 ? '1 more yr' : `${left} more yrs`
}

/**
 * His pay for the line, or null when the source has none (no "$0", no
 * "unknown"). `season` is the year this season ends (2027 is 2026-27).
 *
 * "per ESPN" (SM-43): ESPN counts an option year for some players (Jalen
 * Brunson, Julius Randle) and not for others (Bradley Beal, Day'Ron Sharpe),
 * and misses some new deals (Victor Wembanyama), so the hover can't say
 * which. Checked against Salary Swish, 2026-12-30.
 */
export function bioSalary(bio: Bio, season: number): BioSalary | null {
  const salary = bio.salary
  if (!salary || !(salary.pay > 0)) return null
  const ends = salary.lastSeason ? ` His deal ends after the ${seasonLabel(salary.lastSeason)} season (per ESPN).` : ''
  const years = yearsLeft(salary.lastSeason, season)
  return {
    text: shortMoney(salary.pay),
    ...(years && { years }),
    title: `He is paid ${longMoney(salary.pay)} this season (${seasonLabel(season)}).${ends}`,
  }
}

/**
 * The roster player the Player box holds, spelled as the roster spells him
 * ("lebron james" -> "LeBron James"), or null: Team leaders, an empty box, a
 * team, a half-typed or unknown name. Only an exact name gets a line, so
 * nothing loads or flickers while typing.
 */
export function bioPlayer(query: QueryState, players: readonly string[]): string | null {
  if (isLeaders(query)) return null
  const typed = normalizeName(query.player).trim().replace(/\s+/g, ' ')
  if (!typed) return null
  return players.find((name) => normalizeName(name) === typed) ?? null
}

/** "2016-17" for the season that ended in 2017; "1999-00" for 2000. */
export function seasonLabel(year: number): string {
  return `${year - 1}-${String(year % 100).padStart(2, '0')}`
}

/**
 * The years of a run of seasons: "2016-17" for one, "2015-18" for seasons
 * in a row (2015-16 to 2017-18), each one listed when there is a gap.
 */
export function yearsLabel(seasons: readonly BioSeason[]): string {
  const years = seasons.map((s) => s.year)
  if (years.length === 0) return ''
  if (years.length === 1) return seasonLabel(years[0]!)
  const inARow = years.every((year, i) => i === 0 || year === years[i - 1]! + 1)
  if (!inARow) return years.map(seasonLabel).join(', ')
  return `${years[0]! - 1}-${String(years.at(-1)! % 100).padStart(2, '0')}`
}

/**
 * The whole draft of one year, pick by pick, on ESPN (SM-49). Every year in
 * the data, 2003 to 2026, was opened on 2026-12-31: all have a page.
 */
export function draftUrl(year: number): string {
  return `https://www.espn.com/nba/draft/rounds/_/season/${year}`
}

/** The same draft on Basketball-Reference, with each pick's NBA career numbers (SM-49). */
export function draftStatsUrl(year: number): string {
  return `https://www.basketball-reference.com/draft/NBA_${year}.html`
}

/** ESPN's oldest college season with a team page. */
const FIRST_COLLEGE_PAGE = 2003

/**
 * That college team in that season on ESPN: every teammate with his
 * numbers. Null for a season ESPN has no page for.
 */
export function collegeUrl(collegeId: string, year: number): string | null {
  if (year < FIRST_COLLEGE_PAGE) return null
  return `https://www.espn.com/mens-college-basketball/team/stats/_/id/${collegeId}/season/${year}`
}

const isUsa = (country?: string): boolean => country === 'USA' || country === 'United States'

/** "1st", "2nd", "3rd", "4th", "11th", "12th", "21st", "22nd". */
export function ordinal(n: number): string {
  const teen = n % 100 >= 11 && n % 100 <= 13
  const end = teen ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'
  return `${n}${end}`
}

/** His NBA year from the seasons he played before this one: 0 "Rookie", 1 "2nd year", 10 "11th year". */
export function yearWord(experience: number | undefined): string | null {
  if (experience === undefined || !Number.isInteger(experience) || experience < 0) return null
  return experience === 0 ? 'Rookie' : `${ordinal(experience + 1)} year`
}

/** Whole years from `born` to `today` (both "YYYY-MM-DD"); null when either is not a date. */
export function ageOn(born: string | undefined, today: string): number | null {
  const b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(born ?? '')
  const t = /^(\d{4})-(\d{2})-(\d{2})$/.exec(today)
  if (!b || !t) return null
  const [by, bm, bd] = b.slice(1).map(Number) as [number, number, number]
  const [ty, tm, td] = t.slice(1).map(Number) as [number, number, number]
  const hadBirthday = tm > bm || (tm === bm && td >= bd)
  return ty - by - (hadBirthday ? 0 : 1)
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "January 4, 2004". */
export function longDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  return `${MONTHS[m - 1]} ${d}, ${y}`
}

/** "12 Mar 2006": short, for the line (SM-41). */
export function shortDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  return `${d} ${MONTHS[m - 1]!.slice(0, 3)} ${y}`
}

/** His age and NBA year, read as one pair ("22 · 4th year"), with one hover for both (SM-26). */
export interface BioAgeYear {
  /** "22"; missing: no birth date in the data. */
  age?: string
  /** SM-41: "born 4 Jan 2004", and on the day itself "born 4 Jan 2004, birthday today"; missing with the age. */
  born?: string
  /** "4th year", "Rookie"; missing: ESPN has no count for him. */
  year?: string
  /** "Born January 4, 2004: he is 22." */
  ageText?: string
  /** "This is his 4th NBA season; his first was 2023-24." */
  yearText?: string
  /** Both sentences, for the hover. */
  title: string
}

/**
 * His age today and his NBA year, or null when the data has neither.
 * `today` is "YYYY-MM-DD"; `season` is the year this season ends (2027 is 2026-27).
 */
export function bioAgeYear(bio: Bio, today: string, season: number): BioAgeYear | null {
  const age = ageOn(bio.born, today)
  const year = yearWord(bio.experience)
  if (age === null && year === null) return null
  const ageText = age === null ? undefined : `Born ${longDate(bio.born!)}: he is ${age}.`
  // SM-41: the same day and month as today.
  const birthday = age !== null && bio.born!.slice(5) === today.slice(5)
  let yearText: string | undefined
  if (year !== null) {
    const exp = bio.experience!
    // ESPN's first season when it has one; else counted back from this one.
    const first = bio.debut ?? season - exp
    yearText =
      exp === 0
        ? `This is his first NBA season (${seasonLabel(season)}).`
        : `This is his ${ordinal(exp + 1)} NBA season; his first was ${seasonLabel(first)}.`
  }
  return {
    ...(age !== null && { age: String(age), born: `born ${shortDate(bio.born!)}${birthday ? ', birthday today' : ''}`, ageText }),
    ...(year !== null && { year, yearText }),
    title: [ageText, yearText].filter(Boolean).join(' '),
  }
}

/** One row of the player's box (SM-52): a label, then short facts and links on one line. */
export interface BioRow {
  key: 'shooting' | 'age' | 'nba' | 'draft' | 'teams' | 'from' | 'pay' | 'data'
  label: string
  parts: (string | BioLink)[]
  /** The same in whole sentences, for the hover. */
  title?: string
}

/** What the box needs besides his record. */
export interface BioContext {
  name: string
  /** The year this season ends (2027 is 2026-27). */
  season: number
  /** "YYYY-MM-DD". */
  today: string
  /** His numbers this season (SM-41); null while they load, 'none' when he has no games. */
  stats: SeasonStats | 'none' | null
}

const perGame = (season: BioSeason): string => {
  const numbers = [
    season.points !== undefined && `${season.points.toFixed(1)} points`,
    season.rebounds !== undefined && `${season.rebounds.toFixed(1)} rebounds`,
    season.assists !== undefined && `${season.assists.toFixed(1)} assists`,
  ].filter(Boolean)
  return numbers.length ? `${numbers.join(', ')} a game` : ''
}

/** Every college season in words, one per line: "Davidson, 2007-08: 25.9 points, 4.6 rebounds, 2.9 assists a game." */
function collegeText(colleges: readonly BioCollege[]): string {
  return colleges
    .flatMap((college) =>
      college.seasons.length === 0
        ? [`${college.name}.`]
        : college.seasons.map((season) => {
            const numbers = perGame(season)
            return `${college.name}, ${seasonLabel(season.year)}${numbers ? `: ${numbers}` : ''}.`
          }),
    )
    .join('\n')
}

/** Where he is from, his last college (the hover has them all), and his stats against the teams near home. */
function fromRow(bio: Bio, name: string): BioRow {
  const from = bio.from
  const place = from && [from.city, from.state, isUsa(from.country) ? '' : from.country].filter(Boolean).join(', ')
  const parts: (string | BioLink)[] = place ? [`${place} ·`] : []
  const colleges = bio.colleges ?? []
  const last = colleges.at(-1)
  if (!last) parts.push('no US college')
  else {
    const years = yearsLabel(last.seasons)
    const lastYear = last.seasons.at(-1)?.year
    const href = lastYear ? collegeUrl(last.id, lastYear) : null
    const text = years ? `${last.name} ${years}` : last.name
    parts.push(href && lastYear ? { text, href, title: `His teammates at ${last.name} in ${seasonLabel(lastYear)}, on ESPN.` } : text)
    if (colleges.length > 1) parts.push(`(${ordinal(colleges.length)} college)`)
  }
  const homeLinks = hometownLinks(name, bio)
  if (homeLinks.length > 0) parts.push('·', ...homeLinks)
  return { key: 'from', label: 'From', parts, title: last ? collegeText(colleges) : 'He did not play for a US college.' }
}

/** The box's rows, each one short line (SM-52). A fact the sources do not have leaves its row out. */
export function bioRows(bio: Bio, { name, season, today, stats }: BioContext): BioRow[] {
  const rows: BioRow[] = []
  const shooting = stats === 'none' ? NO_GAMES : stats && shootingText(stats)
  if (shooting) rows.push({ key: 'shooting', label: 'Shooting', parts: [shooting], ...(stats && stats !== 'none' && { title: seasonText(stats) }) })

  // SM-26: his age and NBA year.
  const ageYear = bioAgeYear(bio, today, season)
  if (ageYear?.age) rows.push({ key: 'age', label: 'Age', parts: [`${ageYear.age} · ${ageYear.born}`], title: ageYear.ageText })
  if (ageYear?.year) {
    const nth = ordinal(bio.experience! + 1)
    rows.push({ key: 'nba', label: 'NBA', parts: [`${nth} season · since ${seasonLabel(bio.debut ?? season - bio.experience!)}`], title: ageYear.yearText })
  }

  const draft = bio.draft
  rows.push(
    draft
      ? {
          key: 'draft',
          label: 'Draft',
          parts: [
            [draft.year, `round ${draft.round}, pick ${draft.pick}`, draft.team].filter(Boolean).join(' · '),
            { text: 'every pick', href: draftUrl(draft.year), title: `See every pick of the ${draft.year} draft on ESPN.` },
            {
              text: 'career stats',
              href: draftStatsUrl(draft.year),
              title: `Basketball-Reference: every player picked in ${draft.year}, with his numbers over his whole NBA career.`,
              small: true,
            },
          ],
          title: `${draft.year}: round ${draft.round}, pick ${draft.pick}${draft.teamName ? `, by the ${draft.teamName}` : ''}.`,
        }
      : { key: 'draft', label: 'Draft', parts: ['Not drafted'], title: 'No team picked him in the draft. He signed with a team afterwards.' },
  )

  // SM-31, SM-32: his NBA teams, and every trade and signing in full behind the arrow.
  const moves = movesLink(name, bio.bbref)
  const stints = bio.stints ?? []
  rows.push({
    key: 'teams',
    label: 'Teams',
    parts: [stints.length > 0 ? teamsText(stints, season, bio.team) : 'No NBA games yet', { text: '', href: moves.href, title: `${moves.text}. ${moves.title}` }],
    ...(stints.length > 0 && { title: stints.map((stint) => stintText(stint, season, bio.team)).join('\n') }),
  })

  rows.push(fromRow(bio, name))

  // SM-24: his pay, when the source has it for this season.
  const pay = bioSalary(bio, season)
  if (pay) {
    const ends = bio.salary?.lastSeason ? ` · deal ends ${seasonLabel(bio.salary.lastSeason)}` : ''
    rows.push({ key: 'pay', label: 'Pay', parts: [`${pay.text} this season${ends}`], title: pay.title })
  }
  return rows
}

/** The last row of the box (SM-47): how old the data is ("Data from 29 Dec"), `synced` being the day of the last update that changed something. */
export function syncedRow(synced: string): BioRow {
  return { key: 'data', label: '', parts: [`Data from ${shortDate(synced).replace(/ \d{4}$/, '')}`], title: 'The app looks for new data once a day.' }
}

/** His team now at the start of the line (SM-24): its logo, its code, and the team to pick in Team leaders. */
export interface BioTeam {
  /** As the NBA writes it: "SAS". */
  code: string
  /** The team's name as the Team box spells it: "Spurs". */
  name: string
  /** Its logo on ESPN's image server. */
  logo: string
}

/** His team now, or null when the source has none (a free agent) or the code is not one of the 30 teams. */
export function bioTeam(bio: Bio): BioTeam | null {
  if (!bio.team) return null
  const name = Object.keys(TEAM_TRICODES).find((team) => TEAM_TRICODES[team] === bio.team)
  const logo = name ? logoUrl(name) : null
  return name && logo ? { code: bio.team, name, logo } : null
}
