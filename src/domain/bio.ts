import { isLeaders } from './availability'
import { logoUrl } from './face'
import { normalizeName } from './playerSearch'
import { nearTeams, placeKey, type Spot } from './hometown'
import { buildQuestion, DEFAULT_QUERY, type QueryState } from './query'
import { TEAM_TRICODES } from './rotations'
import { statmuseUrl } from './slug'
import { stintText, type Stint } from './teams'
import { movesLink } from './transactions'

/**
 * A player's background (SM-4): where he was picked in the draft, his US
 * college seasons and where he is from. The data comes from ESPN (see
 * `data/bios.ts`); this file only says who gets a line and how it reads.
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

/** A link on the FROM line (SM-33): his stats against a team near where he is from. */
export interface HomeLink {
  /** "His stats vs the Rockets" */
  text: string
  /** The StatMuse page of the question. */
  href: string
  /** "Ask StatMuse: De'Aaron Fox stats vs Rockets" */
  title: string
}

/**
 * One link per NBA team within 100 km of his hometown, nearest first; none
 * when the hometown is not on the map (outside the US and Canada, or not
 * found). The question is built the way the builder builds it: his name,
 * "stats", "vs" the team. His own team is not left out.
 */
export function hometownLinks(name: string, bio: Bio): HomeLink[] {
  if (!bio.home) return []
  return nearTeams(bio.home).map((team) => {
    const question = buildQuestion({ ...DEFAULT_QUERY, player: name, opponent: [team] })
    return { text: `His stats vs the ${team}`, href: statmuseUrl(question), title: `Ask StatMuse: ${question}` }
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

/** One piece of the short line; a link when there is a page to open. */
export interface BioPart {
  key: 'draft' | 'college' | 'home'
  text: string
  href?: string
  /** What the link opens, in plain words (its hover and screen-reader name). */
  linkLabel?: string
}

const isUsa = (country?: string): boolean => country === 'USA' || country === 'United States'

function draftPart(bio: Bio, fit: BioFit): BioPart {
  const draft = bio.draft
  if (!draft) return { key: 'draft', text: 'Not drafted' }
  const round = draft.round > 1 ? `round ${draft.round}, ` : ''
  // Step 1 of fitting: the drafting team goes when it is his team now.
  const sameTeam = fit >= 1 && draft.team === bio.team
  const team = draft.team && !sameTeam ? ` (${draft.team})` : ''
  return {
    key: 'draft',
    text: `Draft ${draft.year}, ${round}pick ${draft.pick}${team}`,
    href: draftUrl(draft.year),
    linkLabel: `See every pick of the ${draft.year} draft on ESPN`,
  }
}

function collegePart(bio: Bio, fit: BioFit): BioPart | null {
  // The line names the last school; the details list them all.
  const last = bio.colleges?.at(-1)
  // Step 2 of fitting: "No US college" goes; step 3: a real college moves into the details.
  if (!last) return fit >= 2 ? null : { key: 'college', text: 'No US college' }
  if (fit >= 3) return null
  const years = yearsLabel(last.seasons)
  const lastYear = last.seasons.at(-1)?.year
  const href = lastYear ? collegeUrl(last.id, lastYear) : null
  return {
    key: 'college',
    text: years ? `${last.name} ${years}` : last.name,
    ...(href && lastYear && { href, linkLabel: `See the ${last.name} team of ${seasonLabel(lastYear)}` }),
  }
}

function homePart(bio: Bio): BioPart | null {
  const from = bio.from
  if (!from) return null
  // US-born: city and state. Born elsewhere: the country.
  const text = isUsa(from.country) ? [from.city, from.state].filter(Boolean).join(', ') : (from.country ?? from.city ?? '')
  return text ? { key: 'home', text } : null
}

/**
 * How much the line gave up to fit on a computer (SM-26):
 * 0 everything; 1 the drafting team, when it is his team now; 2 also
 * "No US college"; 3 also his college (it stays in the details); 4 also the
 * years left on his deal (SM-43), never his pay. Nothing is ever cut short
 * with "…".
 */
export type BioFit = 0 | 1 | 2 | 3 | 4

/** One way to lay the line out: what it gives up, on one row or on two. */
export interface BioLayout {
  fit: BioFit
  wrap: boolean
}

/**
 * The layouts a computer tries, in order, until one fits (SM-41). The
 * birthday made the line longer, so it goes on two rows before it gives up
 * his college; the last one is used whether it fits or not.
 */
export const BIO_LAYOUTS: readonly BioLayout[] = [
  { fit: 0, wrap: false },
  { fit: 1, wrap: false },
  { fit: 2, wrap: false },
  { fit: 0, wrap: true },
  { fit: 1, wrap: true },
  { fit: 2, wrap: true },
  { fit: 3, wrap: true },
  { fit: 4, wrap: true },
]

/**
 * Where he came from, the end of the line: "Draft 2023, pick 1 (SAS) · No US
 * college · France". His team, age, NBA year and pay come before it.
 */
export function bioParts(bio: Bio, fit: BioFit = 0): BioPart[] {
  return [draftPart(bio, fit), collegePart(bio, fit), homePart(bio)].filter((part) => part !== null)
}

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

/** One line of the full details, with the page it can open. */
export interface BioDetail {
  label: string
  text: string
  href?: string
  linkText?: string
  /** Its hover, when the row needs a word more. */
  title?: string
  /** What the row is, when the page needs to find it: 'stint' is one team on the TEAMS line (SM-31), 'moves' the link under it (SM-32). */
  kind?: 'stint' | 'moves'
  /** SM-33: more links after the text (the FROM line's "His stats vs the Rockets"). */
  links?: HomeLink[]
  /** SM-49: a second, smaller link after the first (the DRAFT line's career stats). */
  small?: { href: string; text: string; title: string }
}

const perGame = (season: BioSeason): string => {
  const numbers = [
    season.points !== undefined && `${season.points.toFixed(1)} points`,
    season.rebounds !== undefined && `${season.rebounds.toFixed(1)} rebounds`,
    season.assists !== undefined && `${season.assists.toFixed(1)} assists`,
  ].filter(Boolean)
  return numbers.length ? `${numbers.join(', ')} a game` : ''
}

/**
 * Everything, in full sentences: the draft with the team's whole name, each
 * college season with its per-game numbers and a link to that team, and the
 * birthplace with its city, and his pay this season (`season`: the year it
 * ends) when known.
 */
export function bioDetails(bio: Bio, season?: number, today?: string, name?: string): BioDetail[] {
  const details: BioDetail[] = []
  // SM-26: his age and NBA year first, in full.
  const ageYear = season === undefined || today === undefined ? null : bioAgeYear(bio, today, season)
  if (ageYear?.ageText) details.push({ label: 'Age', text: ageYear.ageText })
  if (ageYear?.yearText) details.push({ label: 'NBA', text: ageYear.yearText })
  const draft = bio.draft
  if (draft) {
    const by = draft.teamName ? `, by the ${draft.teamName}` : ''
    details.push({
      label: 'Draft',
      text: `${draft.year}: round ${draft.round}, pick ${draft.pick}${by}.`,
      href: draftUrl(draft.year),
      linkText: `Every pick of the ${draft.year} draft`,
      small: {
        href: draftStatsUrl(draft.year),
        text: 'career stats of this class',
        title: `Basketball-Reference: every player picked in ${draft.year}, with his numbers over his whole NBA career.`,
      },
    })
  } else {
    details.push({ label: 'Draft', text: 'No team picked him in the draft. He signed with a team afterwards.' })
  }

  // SM-31: his NBA teams, one row each, oldest first; the label only on the first.
  if (season !== undefined)
    bio.stints?.forEach((stint, i) =>
      details.push({
        label: i === 0 ? 'Teams' : '',
        kind: 'stint',
        text: stintText(stint, season, bio.team),
        ...(!stint.how && { title: 'The sources do not say how he got to this team.' }),
      }),
    )
  // SM-32: under the TEAMS line (under DRAFT when there is none), every trade and signing in full.
  if (name) {
    const moves = movesLink(name, bio.bbref)
    details.push({ label: '', kind: 'moves', text: '', href: moves.href, linkText: moves.text, title: moves.title })
  }

  const colleges = bio.colleges ?? []
  if (colleges.length === 0) details.push({ label: 'College', text: 'He did not play for a US college.' })
  for (const college of colleges) {
    if (college.seasons.length === 0) details.push({ label: 'College', text: `${college.name}.` })
    for (const season of college.seasons) {
      const numbers = perGame(season)
      const href = collegeUrl(college.id, season.year)
      details.push({
        label: 'College',
        text: `${college.name}, ${seasonLabel(season.year)}${numbers ? `: ${numbers}` : ''}.`,
        ...(href && { href, linkText: 'His teammates that season' }),
      })
    }
  }

  const from = bio.from
  const place = from && [from.city, from.state, isUsa(from.country) ? '' : from.country].filter(Boolean).join(', ')
  // SM-33: his stats against the teams near his hometown, after the place.
  const homeLinks = name ? hometownLinks(name, bio) : []
  if (place) details.push({ label: 'From', text: `${place}.`, ...(homeLinks.length > 0 && { links: homeLinks }) })
  // SM-24: his pay, when the source has it for this season.
  const pay = season === undefined ? null : bioSalary(bio, season)
  if (pay) details.push({ label: 'Pay', text: pay.title })
  return details
}

/** The last row of the details (SM-47): how old the data is ("Data from 29 Dec."), `synced` being the day of the last update that changed something. */
export function syncedDetail(synced: string): BioDetail {
  const day = shortDate(synced).replace(/ \d{4}$/, '')
  return { label: 'Updated', text: `Data from ${day}. The app looks for new data once a day.` }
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
