import { isLeaders, isLeague } from './availability'
import { playerBoxTeam, subject, type QueryState } from './query'
import type { SiteLink, SitePlayer } from './sites'
import { slugify } from './slug'

/**
 * Salary Swish (SM-29): a free NBA pay site. A player's page lists every
 * contract of his career, each season's pay, the player and team option
 * years, and the year he becomes a free agent. The owner asked for it
 * (2026-12-18) instead of a box built from our own data: no free source
 * could be read at sync time (HoopsHype, Spotrac and Basketball-Reference
 * all turn scripts away).
 *
 * Its player pages (found 2026-12-17 through a web search, since the site
 * turns scripts away too): /players/<first-last>, accents and dots dropped
 * ("Nikola Jokić" -> nikola-jokic, "Trey Murphy III" -> trey-murphy-iii),
 * but "Jr." is joined to the last name with no dash
 * ("Jaren Jackson Jr." -> jaren-jacksonjr, "Michael Porter Jr." ->
 * michael-porterjr).
 */
export const SALARY_SWISH = 'https://www.salaryswish.com'

const NAME = 'Salary Swish'

/** His page's name in Salary Swish addresses. */
export function salarySwishSlug(name: string): string {
  return slugify(name).replace(/-jr$/, 'jr')
}

/**
 * The Salary Swish button: only for a roster player (a page we know).
 * Null for a team, the league, a name not on a roster, or nothing picked:
 * no button, never a dead link.
 */
export function salarySwishSiteLink(query: QueryState, player: SitePlayer): SiteLink | null {
  if (!subject(query) || isLeague(query) || isLeaders(query) || playerBoxTeam(query) !== null) return null
  const slug = player.name ? salarySwishSlug(player.name) : ''
  if (!slug) return null
  return {
    site: 'salaryswish',
    name: NAME,
    what: 'Pay',
    href: `${SALARY_SWISH}/players/${slug}`,
    tip: `${NAME}: what ${player.name} is paid. Every contract he has signed, the pay for each season, the years he or his team can choose to end it, and when he can sign with any team.`,
  }
}
