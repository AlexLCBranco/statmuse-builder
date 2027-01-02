import { isGameLog, isLeague, isLeaders, offersFilter } from './availability'
import type { Bio } from './bio'
import { TEAMS } from './options'
import { effectivePeriod, effectiveStat, joinNames, playerBoxTeam, subject, type QueryState } from './query'
import { possessive, TEAM_TRICODES } from './rotations'
import { movesLink } from './transactions'

/**
 * Links to other stats sites for the current selection (SM-5). Each site is
 * here for something StatMuse does not do well, and is free with no sign-in:
 *
 * - ESPN: a whole table at once. Every split of a player on one page (home,
 *   away, wins, losses, each month, each opponent), every game in one list,
 *   a team's or the league's players in a table you can sort by any column.
 *   StatMuse answers one split per question, hides its tables behind a
 *   sign-up prompt after a few questions, and ranks turnovers the wrong way.
 * - Basketball-Reference: the whole career on one page (every season,
 *   playoffs, advanced numbers, awards), a team's whole season, and the top
 *   20 of the league in every number at once.
 * - CraftedNBA: the shot chart and skill ratings (how well he shoots,
 *   passes, defends, compared with the league). StatMuse has neither.
 * - Basketball-Reference's Transactions (SM-44): every trade and signing of
 *   a player, the page the details box also links to (`movesLink`).
 * - NBA.com (SM-8): potential assists, from its passing table. StatMuse
 *   does not know this number.
 *
 * Each link opens the same thing as the question where the site has it, or
 * the closest page. Every kind of link is checked on the live sites
 * (scripts/check-sites.mjs, and e2e/sites.spec.ts in live runs).
 */

export type Site = 'rotations' | 'espn' | 'bbref' | 'trades' | 'crafted' | 'nba' | 'hoopsjunkie' | 'salaryswish' | 'radarnba' | 'propsmadness' | 'databallr' | 'databallr-last' | 'transactions'

export interface SiteLink {
  site: Site
  /** The site's name, as the button shows it. */
  name: string
  /** What the link opens, in a few plain words: the first line of the hover (SM-51). */
  what: string
  /** Null: shown, but there is nowhere to go (the site has no page for him). */
  href: string | null
  /** The rest of the hover: what opens, and why it is worth it; '' when `what` says it all. */
  tip: string
}

/** The button's hover (SM-51: the button shows only the name): a few words, then the whole story. */
export function siteHover(link: SiteLink): string {
  return link.tip ? `${link.what}\n${link.tip}` : link.what
}

const ESPN = 'https://www.espn.com'
const BBREF = 'https://www.basketball-reference.com'
const CRAFTED = 'https://craftednba.com'
const NBA_PASSING = 'https://www.nba.com/stats/players/passing'

/** ESPN writes six teams its own way in addresses. */
const ESPN_CODES: Readonly<Record<string, string>> = { GSW: 'gs', NOP: 'no', NYK: 'ny', SAS: 'sa', UTA: 'utah', WAS: 'wsh' }
/** So does Basketball-Reference, for three. */
const BBREF_CODES: Readonly<Record<string, string>> = { BKN: 'BRK', CHA: 'CHO', PHX: 'PHO' }

export const espnTeamCode = (tricode: string): string => ESPN_CODES[tricode] ?? tricode.toLowerCase()
export const bbrefTeamCode = (tricode: string): string => BBREF_CODES[tricode] ?? tricode

/**
 * ESPN's league table for each stat chip: which of its three tables has the
 * column, and the column's name in the address.
 */
const ESPN_SORT: Readonly<Record<string, readonly [table: string, column: string]>> = {
  points: ['offensive', 'avgPoints'],
  rebounds: ['general', 'avgRebounds'],
  assists: ['offensive', 'avgAssists'],
  'field goals attempted': ['offensive', 'avgFieldGoalsAttempted'],
  'field goals made': ['offensive', 'avgFieldGoalsMade'],
  'three pointers attempted': ['offensive', 'avgThreePointFieldGoalsAttempted'],
  'three pointers made': ['offensive', 'avgThreePointFieldGoalsMade'],
  steals: ['defensive', 'avgSteals'],
  blocks: ['defensive', 'avgBlocks'],
  turnovers: ['offensive', 'avgTurnovers'],
  minutes: ['general', 'avgMinutes'],
}

/** NBA.com's id for each team, read from the Team menu on its passing page (2026-12-01). */
export const NBA_TEAM_IDS: Readonly<Record<string, string>> = {
  ATL: '1610612737', BOS: '1610612738', BKN: '1610612751', CHA: '1610612766', CHI: '1610612741',
  CLE: '1610612739', DAL: '1610612742', DEN: '1610612743', DET: '1610612765', GSW: '1610612744',
  HOU: '1610612745', IND: '1610612754', LAC: '1610612746', LAL: '1610612747', MEM: '1610612763',
  MIA: '1610612748', MIL: '1610612749', MIN: '1610612750', NOP: '1610612740', NYK: '1610612752',
  OKC: '1610612760', ORL: '1610612753', PHI: '1610612755', PHX: '1610612756', POR: '1610612757',
  SAC: '1610612758', SAS: '1610612759', TOR: '1610612761', UTA: '1610612762', WAS: '1610612764',
}

/** "2026-27" -> "2025-26". */
export function previousSeason(season: string): string {
  const start = Number(season.slice(0, 4)) - 1
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`
}

/**
 * The playoffs the link shows: this season's from April 15 of the year it
 * ends (they start about then), else last season's, so the table is not
 * empty. `today` is "YYYY-MM-DD".
 */
export function playoffSeason(season: string, today: string): string {
  return today >= `${seasonEndYear(season)}-04-15` ? season : previousSeason(season)
}

/**
 * Every trade, signing and waiver of the whole league that is done, newest
 * first (SM-54). One fixed page for a player, a team and the league alike.
 * Spotrac turns this repo's browser away (SM-43), so no script or test opens it.
 */
export const TRANSACTIONS_URL = 'https://spotrac.com/nba/transactions'
const TRANSACTIONS: SiteLink = { site: 'transactions', name: 'Transactions', what: 'Trades and signings that are done, whole league', href: TRANSACTIONS_URL, tip: '' }

/** What the question asks that NBA.com's address has no place for, in plain words. */
function nbaLeftOut(query: QueryState): string[] {
  const out: string[] = []
  if (query.quarter) out.push(query.quarter.replace(/^in /, ''))
  if (!isLeaders(query) && query.vsPlayer.trim()) out.push(`games against ${query.vsPlayer.trim()}`)
  if (offersFilter(query, 'withPlayer') && joinNames(query.withPlayer)) out.push(`games with ${joinNames(query.withPlayer)}`)
  if (offersFilter(query, 'without') && joinNames(query.without)) out.push(`games without ${joinNames(query.without)}`)
  if (query.rest) out.push('back-to-backs')
  if (effectivePeriod(query) === 'career') out.push('a whole career')
  return out
}

/**
 * NBA.com's passing table (SM-8) with every filter of the question that its
 * address understands (each one checked on the live page, 2026-12-01): the
 * team, last N games, the opponent, home or away, wins or losses, last
 * season and the playoffs. It has no filter for one player, so a player
 * gets his team's table. Game by game asks for totals (NBA.com has no list
 * of games); otherwise the page's own per-game numbers.
 */
export function nbaPassingUrl(query: QueryState, teamTricode: string | null, season: string, today: string): string {
  const params: [string, string][] = []
  const teamId = teamTricode ? NBA_TEAM_IDS[teamTricode] : undefined
  if (teamId) params.push(['TeamID', teamId])
  if (isGameLog(query)) params.push(['PerMode', 'Totals'])
  const period = effectivePeriod(query)
  const lastN = /^last (\d+) games$/.exec(period)?.[1]
  if (lastN) params.push(['LastNGames', lastN])
  if (period === 'last season') params.push(['Season', previousSeason(season)])
  if (period === 'in the playoffs') params.push(['Season', playoffSeason(season, today)], ['SeasonType', 'Playoffs'])
  // NBA.com takes one opponent: the first one picked (its tooltip says so).
  const first = query.opponent[0]
  const opponent = first ? NBA_TEAM_IDS[TEAM_TRICODES[first] ?? ''] : undefined
  if (opponent) params.push(['OpponentTeamID', opponent])
  if (query.court === 'at home') params.push(['Location', 'Home'])
  if (query.court === 'on the road') params.push(['Location', 'Road'])
  if (query.result === 'in wins') params.push(['Outcome', 'W'])
  if (query.result === 'in losses') params.push(['Outcome', 'L'])
  return params.length ? `${NBA_PASSING}?${new URLSearchParams(params).toString()}` : NBA_PASSING
}

const POTENTIAL = 'A potential assist is a pass to a teammate who shoots right away, made or missed.'

/** The NBA.com button: whose table opens, what a potential assist is, and what it can't show. */
function nbaLink(query: QueryState, href: string | null, whose: string, find?: string): SiteLink {
  const leftOut = nbaLeftOut(query)
  const tip = [
    `NBA.com: how ${whose} players pass, with potential assists. ${POTENTIAL}`,
    find,
    query.opponent.length > 1
      ? `NBA.com takes one team at a time, so it shows games against the ${query.opponent[0]} only.`
      : undefined,
    leftOut.length ? `NBA.com can't pick ${leftOut.join(', ')}, so it shows all games for that.` : undefined,
  ]
  return { site: 'nba', name: 'NBA.com', what: 'Potential assists', href, tip: tip.filter(Boolean).join(' ') }
}

/** The league's players sorted by a stat, most first. An unknown stat sorts by points. */
export function espnLeagueUrl(stat: string): string {
  const [table, column] = ESPN_SORT[stat] ?? ESPN_SORT.points!
  return `${ESPN}/nba/stats/player/_/table/${table}/sort/${column}/dir/desc`
}

/** "2026-27" -> 2027: Basketball-Reference names a season by the year it ends. */
export function seasonEndYear(season: string): number {
  return Number(season.slice(0, 4)) + 1
}

/** Who the links are for: a roster player (spelled as the roster does) and his record, once loaded. */
export interface SitePlayer {
  /** Null: not a roster player (a typed name the roster does not have). */
  name: string | null
  /** Null while it loads, or for a name that is not on a roster. */
  bio: Bio | null
}

/**
 * The buttons for the current selection. No subject: none. The league, a
 * team, or a player each get the pages that fit; a player's ESPN link is
 * his splits (Averages) or his game log (Game by game).
 */
export function siteLinks(
  query: QueryState,
  player: SitePlayer,
  season: string,
  today: string = new Date().toISOString().slice(0, 10),
): SiteLink[] {
  const who = subject(query)
  if (!who) return []
  const year = seasonEndYear(season)

  if (isLeague(query)) {
    return [
      {
        site: 'espn',
        name: 'ESPN',
        what: 'Whole league',
        href: espnLeagueUrl(effectiveStat(query)),
        tip: 'ESPN: every player in the league in one table, most first. Click any column to sort by it.',
      },
      {
        site: 'bbref',
        name: 'Basketball-Reference',
        what: 'League leaders',
        href: `${BBREF}/leagues/NBA_${year}_leaders.html`,
        tip: 'Basketball-Reference: the top 20 of the league in every number, all on one page.',
      },
      nbaLink(query, nbaPassingUrl(query, null, season, today), "the league's"),
      TRANSACTIONS,
    ]
  }

  const team = isLeaders(query) ? who : playerBoxTeam(query)
  if (team !== null) {
    const tricode = TEAMS.includes(team) ? TEAM_TRICODES[team] : undefined
    if (!tricode) return []
    return [
      {
        site: 'espn',
        name: 'ESPN',
        what: 'Whole team',
        href: `${ESPN}/nba/team/stats/_/name/${espnTeamCode(tricode)}`,
        tip: `ESPN: every ${team} player's numbers in one table.`,
      },
      {
        site: 'bbref',
        name: 'Basketball-Reference',
        what: 'Team season',
        href: `${BBREF}/teams/${bbrefTeamCode(tricode)}/${year}.html`,
        tip: `Basketball-Reference: the ${team} season on one page: the roster, the results and every player's numbers.`,
      },
      nbaLink(query, nbaPassingUrl(query, tricode, season, today), `the ${team}`),
      TRANSACTIONS,
    ]
  }

  const name = player.name ?? who
  const espnId = player.bio?.espn
  const gameLog = isGameLog(query)
  // While a roster player's record loads the hover already has its final words.
  const loading = player.name !== null && !player.bio
  const espn: SiteLink = !espnId
    ? {
        site: 'espn',
        name: 'ESPN',
        what: !loading ? 'Search' : gameLog ? 'Every game' : 'Home, away, wins',
        href: `${ESPN}/search/_/q/${encodeURIComponent(name)}`,
        tip: `ESPN: search for ${name}.`,
      }
    : gameLog
      ? {
          site: 'espn',
          name: 'ESPN',
          what: 'Every game',
          href: `${ESPN}/nba/player/gamelog/_/id/${espnId}`,
          tip: `ESPN: every game ${name} played this season, one line each. No sign-up needed.`,
        }
      : {
          site: 'espn',
          name: 'ESPN',
          what: 'Home, away, wins',
          href: `${ESPN}/nba/player/splits/_/id/${espnId}`,
          tip: `ESPN: ${name}'s numbers at home, away, in wins, in losses, each month and against each team, all in one table.`,
        }
  const links: SiteLink[] = [
    {
      site: 'bbref',
      name: 'Basketball-Reference',
      what: 'Whole career',
      href: `${BBREF}/search/search.fcgi?search=${encodeURIComponent(name).replace(/%20/g, '+')}`,
      tip: `Basketball-Reference: ${name}'s whole career on one page: every season, the playoffs, awards and the deeper numbers.`,
    },
    espn,
  ]
  // Only roster players: the site's pages were checked for them one by one.
  if (player.name !== null) {
    const slug = player.bio?.crafted
    links.push({
      site: 'crafted',
      name: 'CraftedNBA',
      what: 'Shot chart',
      href: slug ? `${CRAFTED}/players/${slug}` : null,
      tip:
        slug || !player.bio
          ? `CraftedNBA: where ${name} shoots from, and how good he is at shooting, passing and defending next to the rest of the league.`
          : `CraftedNBA has no page for ${name} yet.`,
    })
    // His team's table: NBA.com has no page for one player. Not a link until his record says which team.
    const teamCode = player.bio?.team
    const teamName = teamCode ? Object.keys(TEAM_TRICODES).find((t) => TEAM_TRICODES[t] === teamCode) : undefined
    links.push(
      nbaLink(
        query,
        teamCode && NBA_TEAM_IDS[teamCode] ? nbaPassingUrl(query, teamCode, season, today) : null,
        teamName ? `the ${teamName}` : `${possessive(name)} team's`,
        `Find ${name} on the list.`,
      ),
    )
    // SM-44: every trade and signing of his. Not Spotrac: it turns this repo's browser away (SM-43).
    const moves = movesLink(name, player.bio?.bbref)
    // Named by what it opens: with the names alone (SM-51) there would be two "Basketball-Reference".
    links.push({ site: 'trades', name: 'Trades', what: 'Every trade and signing', href: moves.href, tip: moves.title })
  }
  links.push(TRANSACTIONS)
  return links
}
