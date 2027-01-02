import { isLeaders, isLeague } from './availability'
import { playerBoxTeam, subject, type QueryState } from './query'
import type { SiteLink, SitePlayer } from './sites'
import { playerSlug } from './teams'

/**
 * databallr (SM-53): a free NBA site, no sign-up needed to read it. Two of
 * its tools, each opened on the player. Their addresses were read in a
 * browser on 2027-01-02, never guessed:
 * - Dashboard: /dashboard/<first-last>/<NBA id>, his percentiles;
 * - Last X Games: /last-games/<NBA id>/<first-last>, his last 5 games (the
 *   number can't go in the address) against the rest of his season.
 * A name is written as NBA.com writes it ("deaaron-fox").
 */
export const DATABALLR = 'https://databallr.com'

/** What the hover adds when we do not know his NBA id: the tool opens on nobody, or on someone else. */
const PICK_HIM = 'Pick the player there.'

/** The two buttons: only for a roster player. None for a team, the league, or a name not on a roster. */
export function databallrSiteLinks(query: QueryState, player: SitePlayer): SiteLink[] {
  if (!subject(query) || isLeague(query) || isLeaders(query) || playerBoxTeam(query) !== null || !player.name) return []
  const id = player.bio?.nba
  const slug = playerSlug(player.name)
  // While his record loads nothing is missing yet.
  const tip = id || !player.bio ? '' : PICK_HIM
  return [
    { site: 'databallr', name: 'databallr', what: 'Percentiles against his peers', href: id ? `${DATABALLR}/dashboard/${slug}/${id}` : `${DATABALLR}/dashboard`, tip },
    { site: 'databallr-last', name: 'databallr · last games', what: 'Last 5 against his season', href: id ? `${DATABALLR}/last-games/${id}/${slug}` : `${DATABALLR}/last-games`, tip },
  ]
}
