import { isLeaders, isLeague } from './availability'
import { TEAMS } from './options'
import { playerBoxTeam, subject, type QueryState } from './query'
import type { SiteLink, SitePlayer } from './sites'
import { slugify } from './slug'

/**
 * PropsMadness (SM-39): research for player props (bets on whether a player
 * gets more or less than a number). Its board is open without signing in,
 * with some players locked behind its paid plan. It has no team pages.
 *
 * A player's page is /nba/players/<name-in-small-letters-with-dashes>. Read
 * from the board on 2026-12-24, which linked six players, all with plain
 * names (Shai Gilgeous-Alexander, Jared McCain, Aday Mara, Jonathan Kuminga,
 * Jaden McDaniels, LaMelo Ball). How the site writes an accent, an
 * apostrophe, a dot or a suffix (Jr., III) was not seen, so those names open
 * the board rather than an invented address. Once one is seen there, add its
 * rule to `propsMadnessSlug`.
 */
export const PROPS_MADNESS = 'https://propsmadness.com/nba'

const NAME = 'PropsMadness'

/** His page's name in PropsMadness addresses, or null for a kind of name not seen there yet. */
export function propsMadnessSlug(name: string): string | null {
  const plain = /^[a-z]+(?:[ -][a-z]+)*$/i.test(name) && !/ (?:jr|sr|ii|iii|iv|v)$/i.test(name)
  return plain ? slugify(name) : null
}

/**
 * The PropsMadness button: a roster player's own page, else tonight's board,
 * with the hover saying why. Null with nothing picked.
 */
export function propsMadnessSiteLink(query: QueryState, player: SitePlayer): SiteLink | null {
  const who = subject(query)
  if (!who) return null
  const board = (tip: string): SiteLink => ({
    site: 'propsmadness',
    name: NAME,
    what: 'Props research',
    href: `${PROPS_MADNESS}/props`,
    tip,
  })

  const team = isLeaders(query) ? who : playerBoxTeam(query)
  if (isLeague(query) || (team !== null && TEAMS.includes(team))) {
    return board(`${NAME} has no team pages: this opens tonight's board.`)
  }
  if (team !== null) return null

  const slug = player.name ? propsMadnessSlug(player.name) : null
  if (!slug) return board(`We don't know the ${NAME} page for ${player.name ?? who}: this opens tonight's board. Look for the name there.`)
  return {
    ...board(`${NAME}: ${player.name}'s page, to help you guess if he gets more or less than a number, like 25 points.`),
    href: `${PROPS_MADNESS}/players/${slug}`,
  }
}
