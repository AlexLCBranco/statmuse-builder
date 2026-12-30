import { SALARY_SWISH_PAGES } from './data/salaryswish'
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
 * michael-porterjr). About 40 players are written another way
 * (shai-gilgeousalexander, carlton-carrington): `data/salaryswish.ts` has
 * them, read from the site's team pages (SM-43, `npm run sync:salaryswish`).
 */
export const SALARY_SWISH = 'https://www.salaryswish.com'

const NAME = 'Salary Swish'

/** His page's name in Salary Swish addresses; '' when the site has no page for him. */
export function salarySwishSlug(name: string): string {
  const page = SALARY_SWISH_PAGES[name]
  return page === undefined ? slugify(name).replace(/-jr$/, 'jr') : (page ?? '')
}

/**
 * His whole contract (SM-43), for the pay on his line: each season's pay,
 * the option years, a trade kicker, and whether he can say no to a trade.
 * Null when the site has no page for him. Spotrac was the owner's first
 * choice, but it turns this repo's browser away (HTTP 403, 2026-12-30), so
 * its player numbers could not be read.
 */
export function contractUrl(name: string): string | null {
  const slug = salarySwishSlug(name)
  return slug ? `${SALARY_SWISH}/players/${slug}` : null
}

/**
 * The Salary Swish button: only for a roster player (a page we know).
 * Null for a team, the league, a name not on a roster, or nothing picked:
 * no button, never a dead link.
 */
export function salarySwishSiteLink(query: QueryState, player: SitePlayer): SiteLink | null {
  if (!subject(query) || isLeague(query) || isLeaders(query) || playerBoxTeam(query) !== null) return null
  const href = player.name ? contractUrl(player.name) : null
  if (!href) return null
  return {
    site: 'salaryswish',
    name: NAME,
    what: 'Pay',
    href,
    tip: `${NAME}: what ${player.name} is paid. Every contract he has signed, the pay for each season, the years he or his team can choose to end it, and when he can sign with any team.`,
  }
}
