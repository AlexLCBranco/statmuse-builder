import { TEAM_TRICODES } from './rotations'
import { SALARY_SWISH } from './salaryswish'
import { espnTeamCode } from './sites'

/**
 * A team's links (SM-46), under what its line says: the depth is on these
 * pages, nothing of it is worked out here. Every address was opened for all
 * 30 teams in a real browser on 2026-12-30.
 *
 * - Payroll & cap, Trades: Salary Swish, where a player's pay goes too
 *   (SM-43). Its team page says "1st apron room" and "2nd apron room" at the
 *   top (minus: over it), so there is no Apron link of its own. Spotrac, the
 *   first choice, turns this repo's browser away (HTTP 403), so its pages
 *   could not be checked. ESPN's team transactions land right as well, but
 *   had nothing after October for the Warriors, two days after a trade.
 * - Draft picks: Pro Sports Transactions lists every pick a team has and
 *   owes with its protection in words. RealGM and Fanspo turn the browser
 *   away. Checked: the Warriors' 2030 first-round pick, "protected top 20,
 *   else second round", as Salary Swish has it.
 * - Depth chart: ESPN.
 */
export interface TeamLink {
  key: 'payroll' | 'picks' | 'depth' | 'trades'
  text: string
  href: string
  /** What opens, for the hover. */
  title: string
}

const PICKS = 'https://www.prosportstransactions.com/basketball/DraftTrades/Future'

/** Salary Swish writes one team its own way; the others are their name in small letters. */
const salarySwishTeam = (team: string): string => (team === '76ers' ? 'sixers' : team.toLowerCase().replace(/ /g, ''))
/** So does Pro Sports Transactions. */
const picksTeam = (team: string): string => (team === 'Trail Blazers' ? 'Blazers' : team)

/** The four links of one of the 30 teams; none for any other name. */
export function teamLinks(team: string): TeamLink[] {
  const code = TEAM_TRICODES[team]
  if (!code) return []
  return [
    {
      key: 'payroll',
      text: 'Payroll & cap',
      href: `${SALARY_SWISH}/teams/${salarySwishTeam(team)}`,
      title: `Salary Swish: what the ${team} pay each player. Look for "apron room" at the top. The apron is a line for spending: a team over it gets fewer ways to add players. A minus means the ${team} are over it.`,
    },
    {
      key: 'picks',
      text: 'Draft picks',
      href: `${PICKS}/${picksTeam(team)}.htm`,
      title: `Pro Sports Transactions: every draft pick the ${team} have or owe. "Protected top 20" means the team keeps the pick if it is one of the first 20.`,
    },
    {
      key: 'depth',
      text: 'Depth chart',
      href: `https://www.espn.com/nba/team/depth/_/name/${espnTeamCode(code)}`,
      title: `ESPN: who starts for the ${team} at each spot, and who comes in next.`,
    },
    {
      key: 'trades',
      text: 'Trades',
      href: `${SALARY_SWISH}/trades/${salarySwishTeam(team)}`,
      title: `Salary Swish: every trade the ${team} made, newest first: who left and who came.`,
    },
  ]
}
