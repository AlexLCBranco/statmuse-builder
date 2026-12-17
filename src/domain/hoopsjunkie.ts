import { isLeaders, isLeague } from './availability'
import { TEAMS } from './options'
import { playerBoxTeam, subject, type QueryState } from './query'
import { TEAM_TRICODES } from './rotations'
import type { SiteLink, SitePlayer } from './sites'
import { slugify } from './slug'

/**
 * Hoops Junkie (SM-28): a free NBA site with live scores, each player's
 * on/off numbers and news, and each team's lineups and salaries.
 *
 * Its pages (found 2026-12-17 through a web search: the site's bot check
 * turns scripts away, so they could not be opened from here):
 * - a player: /player/<first-last>, accents and dots dropped
 *   ("Nikola Jokić" -> nikola-jokic, "Tarris Reed Jr." -> tarris-reed-jr);
 * - a team: /team/<three-letter code>, lowercase (/team/phx);
 * - the home page: today's games, live.
 * calendarkit links each game to /games/<date>/<away>-vs-<home>.
 */
export const HOOPS_JUNKIE = 'https://hoopsjunkie.io'

const NAME = 'Hoops Junkie'

/**
 * The Hoops Junkie button for the current selection, the best page first:
 * the player's own page, else the team's page, else today's games. A roster
 * player gets his page; a name that is not on a roster (no page known) gets
 * today's games. Null when there is nothing to link: no subject, or a team
 * without a code (no button, never a dead link).
 */
export function hoopsJunkieSiteLink(query: QueryState, player: SitePlayer): SiteLink | null {
  const who = subject(query)
  if (!who) return null

  const today: SiteLink = {
    site: 'hoopsjunkie',
    name: NAME,
    what: "Today's games",
    href: `${HOOPS_JUNKIE}/`,
    tip: `${NAME}: today's NBA games with live scores.`,
  }
  if (isLeague(query)) return today

  const team = isLeaders(query) ? who : playerBoxTeam(query)
  if (team !== null) {
    const code = TEAMS.includes(team) ? TEAM_TRICODES[team] : undefined
    if (!code) return null
    return {
      site: 'hoopsjunkie',
      name: NAME,
      what: 'Lineups, pay',
      href: `${HOOPS_JUNKIE}/team/${code.toLowerCase()}`,
      tip: `${NAME}: the ${team} page, with every player, the lineups they use and what each player is paid.`,
    }
  }

  const slug = player.name ? slugify(player.name) : ''
  if (!slug) {
    return { ...today, tip: `${NAME} has no page we know for ${who}, so this opens today's games.` }
  }
  return {
    site: 'hoopsjunkie',
    name: NAME,
    what: 'On/off, news',
    href: `${HOOPS_JUNKIE}/player/${slug}`,
    tip: `${NAME}: ${player.name}'s page. How his team does with him on the court and off it, his games, and his latest news.`,
  }
}
