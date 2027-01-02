import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

import { bioPlayer } from '../../domain/bio'
import { PLAYERS, PLAYERS_SEASON } from '../../domain/data/players'
import type { QueryState } from '../../domain/query'
import { databallrSiteLinks } from '../../domain/databallr'
import { hoopsJunkieSiteLink } from '../../domain/hoopsjunkie'
import { propsMadnessSiteLink } from '../../domain/propsmadness'
import { radarNbaSiteLink } from '../../domain/radarnba'
import { rotationsSiteLink } from '../../domain/rotations'
import { salarySwishSiteLink } from '../../domain/salaryswish'
import { siteHover, siteLinks, type SiteLink } from '../../domain/sites'
import { useDismiss } from '../../lib/useDismiss'
import { PHONE_QUERY, useMediaQuery } from '../../lib/useMediaQuery'
import { useBio } from '../bio/useBio'
import styles from './SiteLinks.module.css'

interface Props {
  query: QueryState
}

/**
 * "Other sites": the current player, team or league on other free stats
 * sites (SM-5), for what StatMuse does not do well (see `domain/sites.ts`).
 * Nothing shows until there is a player or team.
 *
 * First comes the owner's own rotations site (SM-7), its name in orange so
 * it stands out from the others, then Hoops Junkie (SM-28), PropsMadness
 * (SM-39), Radar NBA (SM-38) and databallr's two (SM-53). Salary Swish (SM-29) comes last.
 */
export function SiteLinks({ query }: Props) {
  const name = bioPlayer(query, PLAYERS)
  // The same record as the player's card: his exact pages on each site.
  const bio = useBio(name)
  const player = { name, bio }
  const links = [
    rotationsSiteLink(query),
    hoopsJunkieSiteLink(query, player),
    propsMadnessSiteLink(query, player),
    radarNbaSiteLink(query, player),
    ...databallrSiteLinks(query, player),
    ...siteLinks(query, player, PLAYERS_SEASON),
    salarySwishSiteLink(query, player),
  ].filter((link) => link !== null)
  return links.length > 0 ? <SiteRow links={links} /> : null
}

/** One site's button: its name; the hover says what opens. */
function Chip({ link }: { link: SiteLink }) {
  return (
    // A real link (new tab). One with nowhere to go has no href.
    <a
      className={styles.link}
      href={link.href ?? undefined}
      target="_blank"
      rel="noopener noreferrer"
      aria-disabled={link.href === null}
      role={link.href === null ? 'link' : undefined}
      title={siteHover(link)}
      data-testid={`site-${link.site}`}
    >
      <span className={link.site === 'rotations' ? `${styles.name} ${styles.highlight}` : styles.name}>{link.name}</span>
      <span aria-hidden="true">↗</span>
    </a>
  )
}

/**
 * One row (SM-51): the chips that do not fit wait behind a "+4" button, which
 * opens them in a small list. The row is measured with every chip in it
 * before the browser paints, so nothing flickers. On a phone they are two per
 * row instead, all of them (SM-14).
 */
function SiteRow({ links }: { links: SiteLink[] }) {
  const phone = useMediaQuery(PHONE_QUERY)
  const key = links.map((link) => link.name).join('|')
  // How many chips fit, for these names at this width; null: measure again.
  const [fit, setFit] = useState<{ key: string; count: number } | null>(null)
  const [open, setOpen] = useState(false)
  const row = useRef<HTMLDivElement>(null)
  const more = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(open, more, close)
  const measuring = !phone && fit?.key !== key
  const count = phone || measuring ? links.length : fit!.count
  const rest = links.slice(count)

  useLayoutEffect(() => {
    if (!measuring || !row.current || !more.current) return
    const end = row.current.getBoundingClientRect().right + 0.5
    const rights = [...row.current.querySelectorAll(':scope > a')].map((el) => el.getBoundingClientRect().right)
    const button = more.current.getBoundingClientRect()
    // The gap before the button and the button itself.
    const room = button.right - rights.at(-1)!
    setFit({ key, count: rights.at(-1)! <= end ? rights.length : rights.filter((right) => right + room <= end).length })
  }, [measuring, key])

  useEffect(() => {
    if (!row.current) return
    let last = row.current.clientWidth
    const observer = new ResizeObserver(([entry]) => {
      const width = entry!.target.clientWidth
      if (width === last) return
      last = width
      setFit(null)
    })
    observer.observe(row.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={row} className={styles.row} role="group" aria-label="Other sites" data-testid="sites">
      <span className={styles.label}>Other sites</span>
      {links.slice(0, count).map((link) => (
        <Chip key={link.site} link={link} />
      ))}
      {(measuring || rest.length > 0) && (
        <div ref={more} className={styles.more}>
          <button type="button" className={styles.moreButton} aria-expanded={open} aria-label={`${rest.length} more sites`} title={`Show ${rest.length} more sites`} data-testid="sites-more" onClick={() => setOpen((was) => !was)}>
            +{rest.length || links.length}
          </button>
          <div className={styles.list} hidden={!open} data-testid="sites-list">
            {rest.map((link) => (
              <Chip key={link.site} link={link} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
