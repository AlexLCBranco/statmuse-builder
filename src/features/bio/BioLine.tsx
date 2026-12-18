import { Fragment, useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

import { bioAgeYear, bioDetails, bioParts, bioSalary, bioTeam, MOST_FIT, type BioFit } from '../../domain/bio'
import { useDismiss } from '../../lib/useDismiss'
import styles from './BioLine.module.css'
import { salarySeason, useBio } from './useBio'

interface Props {
  /** A roster player, spelled as the roster spells him. */
  name: string
  /** SM-24: picks his team in Team leaders, as if picked by hand. */
  onPickTeam: (team: string) => void
}

/** Today in the visitor's own time zone, "2026-12-17", for his age. */
function today(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/**
 * The player's line after the action buttons (SM-4, SM-24, SM-26): who he is
 * now first, then where he came from ("SAS · 22 · 4th year · $16.9M · Draft
 * 2023, pick 1 (SAS) · No US college · France"). The team is a button, the
 * draft and college parts are links, and the full details are in a small box
 * that opens when the mouse is over the line or the "i" button is pressed
 * (phones have no hover). The slot keeps its place while the data loads, so
 * nothing jumps.
 *
 * On a computer the line stays on one line: when it does not fit, it gives
 * up parts in the order of `BioFit` (measured before the screen is drawn, so
 * nothing flickers), and only wraps if even that is not enough. Nothing is
 * cut short with "…". On a phone it wraps, as before (SM-18).
 */
export function BioLine({ name, onPickTeam }: Props) {
  const bio = useBio(name)
  const season = salarySeason()
  const team = bio && bioTeam(bio)
  const pay = bio && bioSalary(bio, season)
  const ageYear = bio && bioAgeYear(bio, today(), season)
  const [hover, setHover] = useState(false)
  const [pinned, setPinned] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const lineRef = useRef<HTMLSpanElement>(null)
  const unpin = useCallback(() => setPinned(false), [])
  useDismiss(pinned, box, unpin)
  const open = hover || pinned

  // How much the line gave up to fit; past MOST_FIT it wraps instead.
  const [fit, setFit] = useState<BioFit | 'wrap'>(0)
  // Bumped on every new width, so the line is measured again even when it was already whole.
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const line = lineRef.current
    if (!line || fit === 'wrap') return
    if (line.scrollWidth > line.clientWidth + 1) setFit(fit === MOST_FIT ? 'wrap' : ((fit + 1) as BioFit))
  }, [fit, bio, width])
  // A new width: start again from the whole line.
  useLayoutEffect(() => {
    const slot = box.current
    if (!slot) return
    let last = slot.clientWidth
    const observer = new ResizeObserver(() => {
      if (slot.clientWidth === last) return
      last = slot.clientWidth
      setFit(0)
      setWidth(last)
    })
    observer.observe(slot)
    return () => observer.disconnect()
  }, [])

  const dot = (
    <span className={styles.dot} aria-hidden="true">
      ·
    </span>
  )
  const items: { key: string; node: ReactNode }[] = []
  if (team)
    items.push({
      key: 'team',
      // SM-24: his team now, first; a click shows that team's leaders.
      node: (
        <button
          type="button"
          className={styles.team}
          title={`Show the ${team.name} team leaders`}
          aria-label={`${team.code}: show the ${team.name} team leaders`}
          data-testid="bio-team"
          onClick={() => onPickTeam(team.name)}
        >
          <img className={styles.logo} src={team.logo} alt="" width="16" height="16" />
          {team.code}
        </button>
      ),
    })
  if (ageYear)
    items.push({
      key: 'ageYear',
      // SM-26: age and NBA year read as one pair, with one hover for both.
      node: (
        <span className={styles.pair} title={ageYear.title} data-testid="bio-age-year">
          {ageYear.age && <span data-testid="bio-age">{ageYear.age}</span>}
          {ageYear.age && ageYear.year && dot}
          {ageYear.year && <span data-testid="bio-year">{ageYear.year}</span>}
        </span>
      ),
    })
  if (pay)
    items.push({
      key: 'pay',
      // SM-24: his pay this season, short; the hover says it in full.
      node: (
        <span className={styles.pay} title={pay.title} data-testid="bio-pay">
          {pay.text}
        </span>
      ),
    })
  for (const part of bio ? bioParts(bio, fit === 'wrap' ? MOST_FIT : fit) : [])
    items.push({
      key: part.key,
      node: part.href ? (
        <a className={styles.link} href={part.href} target="_blank" rel="noopener noreferrer" title={part.linkLabel} data-testid={`bio-${part.key}`}>
          {part.text} <span aria-hidden="true">↗</span>
        </a>
      ) : (
        <span className={styles.text} data-testid={`bio-${part.key}`}>
          {part.text}
        </span>
      ),
    })

  return (
    <div
      ref={box}
      className={styles.slot}
      data-testid="bio"
      // Only a real mouse hovers; a finger's "hover" would fight the button.
      onPointerEnter={(event) => event.pointerType === 'mouse' && setHover(true)}
      onPointerLeave={() => setHover(false)}
    >
      {bio && (
        <>
          <span ref={lineRef} className={fit === 'wrap' ? `${styles.line} ${styles.wrap}` : styles.line} data-testid="bio-line" data-fit={fit}>
            {items.map((item, i) => (
              <Fragment key={item.key}>
                {i > 0 && dot}
                {item.node}
              </Fragment>
            ))}
          </span>
          <button
            type="button"
            className={styles.more}
            aria-label={`More about where ${name} comes from`}
            title="Show the full details"
            aria-expanded={open}
            onClick={() => setPinned((wasPinned) => !wasPinned)}
          >
            <svg className={styles.icon} viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
              <path d="M8 7.2v4.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              <circle cx="8" cy="4.8" r="1" fill="currentColor" />
            </svg>
          </button>
          {open && (
            <div className={styles.details} role="group" aria-label={`About ${name}`} data-testid="bio-details">
              <div className={styles.name}>{name}</div>
              {bioDetails(bio, season, today(), name).map((detail, i) => (
                <div key={i} className={styles.detail} title={detail.title} data-testid={detail.kind && `bio-${detail.kind}`}>
                  <span className={styles.label}>{detail.label}</span>
                  <span>
                    {detail.text}{' '}
                    {detail.href && (
                      <a className={styles.detailLink} href={detail.href} target="_blank" rel="noopener noreferrer">
                        {detail.linkText} <span aria-hidden="true">↗</span>
                      </a>
                    )}
                    {detail.links?.map((link) => (
                      <Fragment key={link.href}>
                        {' '}
                        <a className={styles.detailLink} href={link.href} target="_blank" rel="noopener noreferrer" title={link.title} data-testid="bio-home-link">
                          {link.text} <span aria-hidden="true">↗</span>
                        </a>
                      </Fragment>
                    ))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
