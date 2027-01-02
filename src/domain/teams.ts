/**
 * SM-31: every NBA team a player has played for, oldest first, and how he got
 * to each one. Pure and self-contained (no imports), so the sync script
 * (`scripts/sync-teams.mjs`) runs this same code under Node.
 *
 * Two free sources, no key:
 * - ESPN's season log of the player: which teams he played for in each
 *   season. That gives the stints (team, first and last season).
 * - NBA.com's player movement list: every trade, signing and waiver claim
 *   since July 2015. That gives how he got there.
 * His draft spot (from the bios) gives "drafted" for his first team when
 * that team drafted him. Nothing is guessed: no matching move, no "how".
 */

/** How he got to a team. `date` is "YYYY-MM-DD". */
export type Arrival =
  | { by: 'draft'; round: number; pick: number }
  | { by: 'trade'; date: string }
  | { by: 'signing'; date: string }
  | { by: 'waivers'; date: string }

/** One stay with one team; a second stay with the same team is a stint of its own. */
export interface Stint {
  /** The team's name in those years: "Seattle SuperSonics", "San Antonio Spurs". */
  team: string
  /** The franchise as the NBA writes it today: "OKC", "SAS". */
  code: string
  /** First and last season, by the year each ends: 2018 is 2017-18. */
  from: number
  to: number
  /** Missing: the sources don't say how he got there. */
  how?: Arrival
}

/** One trade, signing or waiver claim that brought a player to a team. */
export interface Move {
  date: string
  by: 'trade' | 'signing' | 'waivers'
  /** The team he went to, as the NBA writes it: "SAS". */
  code: string
  /** "deaaron-fox", as NBA.com spells him. */
  player: string
}

/** NBA.com's team names in its movement list, as the NBA writes the team. */
const SLUG_CODES: Readonly<Record<string, string>> = {
  hawks: 'ATL', celtics: 'BOS', nets: 'BKN', hornets: 'CHA', bulls: 'CHI', cavaliers: 'CLE', mavericks: 'DAL', nuggets: 'DEN',
  pistons: 'DET', warriors: 'GSW', rockets: 'HOU', pacers: 'IND', clippers: 'LAC', lakers: 'LAL', grizzlies: 'MEM', heat: 'MIA',
  bucks: 'MIL', timberwolves: 'MIN', pelicans: 'NOP', knicks: 'NYK', thunder: 'OKC', magic: 'ORL', sixers: 'PHI', suns: 'PHX',
  blazers: 'POR', kings: 'SAC', spurs: 'SAS', raptors: 'TOR', jazz: 'UTA', wizards: 'WAS',
}

/** A player's name as NBA.com writes it in addresses: "De'Aaron Fox" -> "deaaron-fox". */
export function playerSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’.]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/**
 * The key a player is matched on between ESPN and NBA.com: his address name
 * without a "Jr." / "II" ending, which one site writes and the other not
 * ("Bobby Portis" on ESPN, "Bobby Portis Jr." on NBA.com).
 */
export function playerKey(name: string): string {
  return playerSlug(name).replace(/-(jr|sr|ii|iii|iv|v)$/, '')
}

interface FeedRow {
  Transaction_Type?: unknown
  TRANSACTION_DATE?: unknown
  TRANSACTION_DESCRIPTION?: unknown
  TEAM_SLUG?: unknown
  PLAYER_SLUG?: unknown
}

/**
 * The moves that bring a player to a team, read from NBA.com's movement list
 * (NBA_Player_Movement.json). Left out: waivers (he leaves), contract
 * changes, a player staying ("re-signed"), and a rookie-scale contract (that
 * is how the list writes a first-round pick signing; the draft says how he
 * got there, and a pick traded on draft night is not in the list).
 */
export function parseMoves(feed: unknown): Move[] {
  const rows = (feed as { NBA_Player_Movement?: { rows?: unknown } } | null)?.NBA_Player_Movement?.rows
  if (!Array.isArray(rows)) throw new Error('Not an NBA.com player movement list')
  const moves: Move[] = []
  for (const row of rows as FeedRow[]) {
    const type = row.Transaction_Type
    const text = String(row.TRANSACTION_DESCRIPTION ?? '')
    const date = String(row.TRANSACTION_DATE ?? '').slice(0, 10)
    const code = SLUG_CODES[String(row.TEAM_SLUG ?? '')]
    const player = String(row.PLAYER_SLUG ?? '')
    if (!code || !player || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue
    let by: Move['by'] | null = null
    if (type === 'Trade' && / received /.test(text)) by = 'trade'
    else if (type === 'Signing' && / signed /.test(text) && !/re-signed/.test(text) && !/Rookie Scale/.test(text)) by = 'signing'
    else if (type === 'AwardOnWaivers') by = 'waivers'
    if (by) moves.push({ date, by, code, player })
  }
  return moves.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
}

/** One season of ESPN's log: the year it ends and the teams he played for, as ESPN lists them. */
export interface LogSeason {
  year: number
  teams: { code: string; name: string }[]
}

/** The season a date falls in, by the year it ends: July 2024 to June 2025 is 2025. */
export function seasonOf(date: string): number {
  const [year, month] = date.split('-').map(Number) as [number, number]
  return month >= 7 ? year + 1 : year
}

/**
 * His stints, oldest first. `seasons` is ESPN's log (any order); `moves` are
 * his own moves (any player's are ignored); `draft` is his draft spot, with
 * the team that picked him.
 */
export function buildStints(
  seasons: readonly LogSeason[],
  moves: readonly Move[],
  draft?: { round: number; pick: number; team?: string },
): Stint[] {
  const ordered = [...seasons].filter((s) => s.teams.length > 0).sort((a, b) => a.year - b.year)
  // Teams in the order he played for them. ESPN does not list the teams of one
  // season by date, so: the team he ended last season with first, then the
  // others by the date they got him, the one he started next season with last.
  const played: { code: string; name: string; year: number }[] = []
  ordered.forEach((season, i) => {
    const before = played.at(-1)?.code
    const after = ordered[i + 1]?.teams.map((t) => t.code)
    const arrival = (code: string) => moves.find((m) => m.code === code && seasonOf(m.date) === season.year)?.date
    const rank = (code: string): string => {
      if (code === before) return '0'
      if (season.teams.length > 1 && after?.length === 1 && after[0] === code) return '9'
      return `1${arrival(code) ?? ''}`
    }
    const teams = season.teams.map((t, at) => ({ ...t, at })).sort((a, b) => (rank(a.code) < rank(b.code) ? -1 : rank(a.code) > rank(b.code) ? 1 : a.at - b.at))
    for (const team of teams) played.push({ code: team.code, name: team.name, year: season.year })
  })

  const stints: Stint[] = []
  for (const stay of played) {
    const last = stints.at(-1)
    if (last && last.code === stay.code) last.to = stay.year
    else stints.push({ team: stay.name, code: stay.code, from: stay.year, to: stay.year })
  }

  stints.forEach((stint, i) => {
    if (i === 0 && draft?.team === stint.code) {
      stint.how = { by: 'draft', round: draft.round, pick: draft.pick }
      return
    }
    // The move that brought him: to this team, after the last season of the
    // team before, and before this stint's first season ended.
    const after = i === 0 ? '' : `${stints[i - 1]!.to - 1}-07-01`
    const before = `${stint.from}-06-30`
    const move = moves.find((m) => m.code === stint.code && m.date >= after && m.date <= before)
    if (move) stint.how = { by: move.by, date: move.date }
  })
  return stints
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "February 2025". */
export function monthYear(date: string): string {
  const [year, month] = date.split('-').map(Number) as [number, number]
  return `${MONTHS[month - 1]} ${year}`
}

const season = (year: number): string => `${year - 1}-${String(year % 100).padStart(2, '0')}`

/** How he got there, in a few words: "traded there in February 2025"; a dash when not known. */
export function arrivalText(how: Arrival | undefined): string {
  if (!how) return '—'
  if (how.by === 'draft') return `drafted (round ${how.round}, pick ${how.pick})`
  if (how.by === 'trade') return `traded there in ${monthYear(how.date)}`
  if (how.by === 'signing') return `signed in ${monthYear(how.date)}`
  return `claimed off waivers in ${monthYear(how.date)}`
}

/**
 * One team in full, for the hover of the box's Teams row: "Sacramento Kings, 2017-18 to 2024-25: drafted
 * (round 1, pick 5)." The last stint reads "to now" when it runs into this
 * season (`now`, the year it ends) with the team he is on today (`team`).
 */
export function stintText(stint: Stint, now: number, team?: string): string {
  const isNow = stint.to >= now && stint.code === team
  const years = isNow ? (stint.from >= now ? `${season(stint.from)}, now` : `${season(stint.from)} to now`) : stint.from === stint.to ? season(stint.from) : `${season(stint.from)} to ${season(stint.to)}`
  return stint.how ? `${stint.team}, ${years}: ${arrivalText(stint.how)}.` : `${stint.team}, ${years}.`
}

/** How he got to the team he is on, short: "traded Feb 2025"; null for a draft pick (the Draft row says it) or when not known. */
function shortArrival(how: Arrival | undefined): string | null {
  if (!how || how.by === 'draft') return null
  const word = { trade: 'traded', signing: 'signed', waivers: 'picked up' }[how.by]
  const [month, year] = monthYear(how.date).split(' ') as [string, string]
  return `${word} ${month.slice(0, 3)} ${year}`
}

/**
 * The box's Teams row (SM-52), all of them on one line: "DAL 2018-24 → LAL
 * 2025- (traded Feb 2025)". A team he joined in the middle of a season starts
 * with that year. Only his last team says how he got there; the hover has
 * every team in full (`stintText`).
 */
export function teamsText(stints: readonly Stint[], now: number, team?: string): string {
  return stints
    .map((stint, i) => {
      const last = i === stints.length - 1
      const start = stint.how && stint.how.by !== 'draft' ? Number(stint.how.date.slice(0, 4)) : stint.from - 1
      const end = last && stint.to >= now && stint.code === team ? '-' : start >= stint.to ? '' : `-${String(stint.to % 100).padStart(2, '0')}`
      const how = last ? shortArrival(stint.how) : null
      return `${stint.code} ${start}${end}${how ? ` (${how})` : ''}`
    })
    .join(' → ')
}
