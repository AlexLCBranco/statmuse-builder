import { isLeaders, isLeague } from './availability'
import { playerBoxTeam, subject, type QueryState } from './query'
import type { SiteLink, SitePlayer } from './sites'

/**
 * Radar NBA (SM-38): a live stat tracker (in Portuguese) the owner uses to
 * follow one player's stat against a target during a game. It is one page
 * with no address per player (checked 2026-12-24), so the button always
 * opens the front page and its hover says to pick the player there.
 */
export const RADAR_NBA = 'https://radarnba.vercel.app/'

const NAME = 'Radar NBA'

/**
 * The Radar NBA button: only for a roster player (it follows games being
 * played now). Null for a team, the league, a name not on a roster, or
 * nothing picked.
 */
export function radarNbaSiteLink(query: QueryState, player: SitePlayer): SiteLink | null {
  if (!subject(query) || isLeague(query) || isLeaders(query) || playerBoxTeam(query) !== null) return null
  if (!player.name) return null
  return {
    site: 'radarnba',
    name: NAME,
    what: 'Live stat tracker',
    href: RADAR_NBA,
    tip: `Opens ${NAME}. Pick the player there.`,
  }
}
