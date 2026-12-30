import { Fragment, useCallback, useRef, useState } from 'react'

import { teamDetails, teamLogo, teamParts } from '../../domain/teamInfo'
import { teamLinks } from '../../domain/teamLinks'
import { useDismiss } from '../../lib/useDismiss'
import styles from './BioLine.module.css'
import { MoreButton } from './MoreButton'
import { useTeamInfo } from './useTeamInfo'

interface Props {
  /** One of the 30 teams, as the Team box spells it. */
  team: string
}

/**
 * A team's line, where a player's stands (SM-45): "GSW · 16-17 · 11th West ·
 * Coach Steve Kerr". The rest is in the same kind of box as a player's: it
 * opens when the mouse is over the line or the "i" button is pressed. The
 * slot keeps its place while the data loads, and the line wraps when it must.
 * Under it, links to the pages with the depth (SM-46): they need no data.
 */
export function TeamLine({ team }: Props) {
  const data = useTeamInfo()
  const info = data?.info[team]
  const [hover, setHover] = useState(false)
  const [pinned, setPinned] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const unpin = useCallback(() => setPinned(false), [])
  useDismiss(pinned, box, unpin)
  const open = hover || pinned
  const logo = teamLogo(team)

  return (
    <div
      ref={box}
      className={styles.slot}
      data-testid="team-line"
      // Only a real mouse hovers; a finger's "hover" would fight the button.
      onPointerEnter={(event) => event.pointerType === 'mouse' && setHover(true)}
      onPointerLeave={() => setHover(false)}
    >
      {/* Always there, so the links never move when the data lands. */}
      <div className={`${styles.top} ${styles.teamTop}`}>
      {data && info && (
        <>
          <span className={`${styles.line} ${styles.wrap}`} data-testid="team-line-text">
            {teamParts(team, info, data.people[team], data.checked).map((part, i) => (
              <Fragment key={part.key}>
                {i > 0 && (
                  <span className={styles.dot} aria-hidden="true">
                    ·
                  </span>
                )}
                <span className={styles.pair} title={part.title} data-testid={`team-${part.key}`}>
                  {part.key === 'team' && logo && <img className={styles.logo} src={logo} alt="" width="16" height="16" />}
                  <span>{part.text}</span>
                </span>
              </Fragment>
            ))}
          </span>
          <MoreButton label={`More about the ${team}`} open={open} onClick={() => setPinned((wasPinned) => !wasPinned)} />
          {open && (
            <div className={styles.details} role="group" aria-label={`About the ${team}`} data-testid="team-details">
              <div className={styles.name}>{team}</div>
              {teamDetails(team, info, data.people[team], data.checked, data.synced).map((detail) => (
                <div key={detail.label} className={styles.detail}>
                  <span className={styles.label}>{detail.label}</span>
                  <span>{detail.text}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      </div>
      <span className={`${styles.line} ${styles.wrap} ${styles.links}`} role="group" aria-label={`More about the ${team} on other sites`} data-testid="team-links">
        {teamLinks(team).map((link) => (
          <a key={link.key} className={styles.link} href={link.href} target="_blank" rel="noopener noreferrer" title={link.title} data-testid={`team-link-${link.key}`}>
            {link.text} <span aria-hidden="true">↗</span>
          </a>
        ))}
      </span>
    </div>
  )
}
