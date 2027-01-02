/**
 * SM-32: the link under the TEAMS line to every trade and signing of his, in
 * full (who went where, for whom). The page is the Transactions part of his
 * Basketball-Reference page; "#all_transactions" is that part's address on
 * the page (checked on the live site, scripts/check-sites.mjs).
 *
 * His page's address needs his Basketball-Reference id ("vanvlfr01"),
 * synced into `data/bbref.ts` (`npm run sync:bbref`). Without one the link
 * is the site's search, which shows a short list to pick him from: its
 * search no longer jumps straight to the player (checked 2026-12-18).
 *
 * No imports, so scripts/sync-bbref.mjs runs this same file under Node.
 */

const BBREF = 'https://www.basketball-reference.com'

/** What the link says to a screen reader; on the screen it is only "↗" (SM-52). */
export const MOVES_TEXT = 'Every trade and signing, in full'

export interface MovesLink {
  href: string
  text: string
  /** Its hover, in plain words. */
  title: string
}

/**
 * A name as both sites can agree on it: no accents, no dots ("A.J." is "AJ") or dashes, no
 * "Jr." or "III". "Luka Dončić" and "Luka Doncic" are the same key, and so
 * are "Jaren Jackson Jr." and "Jaren Jackson".
 */
export function nameKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[.'’]/g, '')
    .replace(/-/g, ' ')
    .split(/\s+/)
    .filter((word) => word && !/^(jr|sr|ii|iii|iv|v)$/.test(word))
    .join(' ')
}

/** Is it a Basketball-Reference player id: five letters or fewer of the last name, two of the first, two digits? */
export function isBbrefId(id: string): boolean {
  return /^[a-z]{1,7}\d{2}$/.test(id)
}

/** His Transactions, straight on his page with the id; else the site's search for his name. */
export function movesLink(name: string, bbrefId: string | undefined): MovesLink {
  if (bbrefId && isBbrefId(bbrefId))
    return {
      href: `${BBREF}/players/${bbrefId[0]}/${bbrefId}.html#all_transactions`,
      text: MOVES_TEXT,
      title: `Basketball-Reference: every trade, signing and waiver of ${name}, with the date, the teams and who went the other way.`,
    }
  return {
    href: `${BBREF}/search/search.fcgi?search=${encodeURIComponent(name).replace(/%20/g, '+')}`,
    text: MOVES_TEXT,
    title: `Basketball-Reference: pick ${name} in the list, then scroll down to Transactions.`,
  }
}
