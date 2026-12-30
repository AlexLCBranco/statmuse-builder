import { bioPlayer } from '../../domain/bio'
import { PLAYERS, PLAYERS_SEASON } from '../../domain/data/players'
import type { QueryState } from '../../domain/query'
import { hoopsJunkieSiteLink } from '../../domain/hoopsjunkie'
import { propsMadnessSiteLink } from '../../domain/propsmadness'
import { radarNbaSiteLink } from '../../domain/radarnba'
import { rotationsSiteLink } from '../../domain/rotations'
import { salarySwishSiteLink } from '../../domain/salaryswish'
import { siteLinks } from '../../domain/sites'
import { useBio } from '../bio/useBio'
import styles from './SiteLinks.module.css'

interface Props {
  query: QueryState
}

/**
 * "Other sites": the current player, team or league on other free stats
 * sites (SM-5), for what StatMuse does not do well (see `domain/sites.ts`).
 * Each button names the site and, in a few words, what opens; its hover
 * says more. Nothing shows until there is a player or team.
 *
 * First comes the owner's own rotations site (SM-7), its name in orange so
 * it stands out from the others. Hoops Junkie (SM-28) comes
 * second: there it keeps the row at two lines on a laptop (last, it made a
 * third line at 1280 px once his ESPN page loaded). Then come
 * PropsMadness (SM-39) and Radar NBA (SM-38), a live stat tracker. Salary
 * Swish (SM-29), after his trades (SM-44), a player's pay over his whole career, comes last.
 */
export function SiteLinks({ query }: Props) {
  const name = bioPlayer(query, PLAYERS)
  // The same record as the background line: his exact pages on each site.
  const bio = useBio(name)
  const rotations = rotationsSiteLink(query)
  const hoopsJunkie = hoopsJunkieSiteLink(query, { name, bio })
  const salarySwish = salarySwishSiteLink(query, { name, bio })
  const propsMadness = propsMadnessSiteLink(query, { name, bio })
  const radarNba = radarNbaSiteLink(query, { name, bio })
  const links = [
    ...(rotations ? [rotations] : []),
    ...(hoopsJunkie ? [hoopsJunkie] : []),
    ...(propsMadness ? [propsMadness] : []),
    ...(radarNba ? [radarNba] : []),
    ...siteLinks(query, { name, bio }, PLAYERS_SEASON),
    ...(salarySwish ? [salarySwish] : []),
  ]
  if (links.length === 0) return null

  return (
    <div className={styles.row} role="group" aria-label="Other sites" data-testid="sites">
      <span className={styles.label}>Other sites</span>
      {links.map((link) => (
        // Real links (new tab). One with nowhere to go has no href.
        <a
          key={link.site}
          className={styles.link}
          href={link.href ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={link.href === null}
          role={link.href === null ? 'link' : undefined}
          title={link.tip}
          data-testid={`site-${link.site}`}
        >
          <span className={link.site === 'rotations' ? `${styles.name} ${styles.highlight}` : styles.name}>{link.name}</span>
          <span className={link.site === 'trades' ? `${styles.what} ${styles.always}` : styles.what}>{link.what}</span>
          <span aria-hidden="true">↗</span>
        </a>
      ))}
    </div>
  )
}
