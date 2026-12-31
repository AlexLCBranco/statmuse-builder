import { Fragment, useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

import { bioAgeYear, bioDetails, bioParts, bioSalary, bioTeam, BIO_LAYOUTS, syncedDetail, type BioDetail } from '../../domain/bio'
import { contractUrl } from '../../domain/salaryswish'
import { NO_GAMES, seasonGroups, seasonText } from '../../domain/season'
import { useDismiss } from '../../lib/useDismiss'
import styles from './BioLine.module.css'
import { KidsRow } from './KidsRow'
import { MoreButton } from './MoreButton'
import { bioSynced, salarySeason, useBio } from './useBio'
import { useSeasonStats } from './useSeasonStats'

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

/** One row of the box: its label, its sentence and the pages it can open. */
function DetailRow({ detail }: { detail: BioDetail }) {
  return (
    <div className={styles.detail} title={detail.title} data-testid={detail.kind && `bio-${detail.kind}`}>
      <span className={styles.label}>{detail.label}</span>
      <span>
        {detail.text}{' '}
        {detail.href && (
          <a className={styles.detailLink} href={detail.href} target="_blank" rel="noopener noreferrer">
            {detail.linkText} <span aria-hidden="true">↗</span>
          </a>
        )}
        {detail.small && (
          <>
            {' '}
            <a className={`${styles.detailLink} ${styles.smallLink}`} href={detail.small.href} target="_blank" rel="noopener noreferrer" title={detail.small.title}>
              {detail.small.text} <span aria-hidden="true">↗</span>
            </a>
          </>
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
  )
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
 * Under it, his numbers this season (SM-41), asked from ESPN when he is picked.
 *
 * On a computer the line takes one row when it fits and two when it does not,
 * giving up parts in the order of `BIO_LAYOUTS` (measured before the screen
 * is drawn, so nothing flickers). Nothing is cut short with "…". On a phone
 * it wraps, as before (SM-18).
 */
export function BioLine({ name, onPickTeam }: Props) {
  const bio = useBio(name)
  const season = salarySeason()
  const team = bio && bioTeam(bio)
  const pay = bio && bioSalary(bio, season)
  const contract = contractUrl(name)
  const ageYear = bio && bioAgeYear(bio, today(), season)
  const stats = useSeasonStats(bio?.espn, season)
  const [hover, setHover] = useState(false)
  const [pinned, setPinned] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const lineRef = useRef<HTMLSpanElement>(null)
  const unpin = useCallback(() => setPinned(false), [])
  useDismiss(pinned, box, unpin)
  const open = hover || pinned

  // Which of BIO_LAYOUTS the line is on.
  const [step, setStep] = useState(0)
  const { fit, wrap } = BIO_LAYOUTS[step]!
  // Bumped on every new width, so the line is measured again even when it was already whole.
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const line = lineRef.current
    if (!line || step === BIO_LAYOUTS.length - 1) return
    // On two rows it is too long when it is taller than two of its parts.
    const tooLong = wrap ? line.offsetHeight > 2.5 * (line.firstElementChild as HTMLElement).offsetHeight : line.scrollWidth > line.clientWidth + 1
    if (tooLong) setStep(step + 1)
  }, [step, wrap, bio, width])
  // A new width: start again from the whole line.
  useLayoutEffect(() => {
    const slot = box.current
    if (!slot) return
    let last = slot.clientWidth
    const observer = new ResizeObserver(() => {
      if (slot.clientWidth === last) return
      last = slot.clientWidth
      setStep(0)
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
          {ageYear.born && dot}
          {ageYear.born && <span data-testid="bio-born">{ageYear.born}</span>}
          {ageYear.age && ageYear.year && dot}
          {ageYear.year && <span data-testid="bio-year">{ageYear.year}</span>}
        </span>
      ),
    })
  if (pay) {
    // SM-24: his pay this season, short; the hover says it in full. SM-43:
    // with the years left, and a click opens his whole contract.
    const text = pay.years && fit < 4 ? `${pay.text} · ${pay.years}` : pay.text
    items.push({
      key: 'pay',
      node: contract ? (
        <a className={styles.link} href={contract} target="_blank" rel="noopener noreferrer" title={`${pay.title} Click to see his whole contract on Salary Swish.`} data-testid="bio-pay">
          {text} <span aria-hidden="true">↗</span>
        </a>
      ) : (
        <span className={styles.pay} title={pay.title} data-testid="bio-pay">
          {text}
        </span>
      ),
    })
  }
  for (const part of bio ? bioParts(bio, fit) : [])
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
        <div className={styles.top}>
          <span ref={lineRef} className={wrap ? `${styles.line} ${styles.wrap}` : styles.line} data-testid="bio-line" data-fit={fit} data-wrap={wrap}>
            {items.map((item, i) => (
              <Fragment key={item.key}>
                {i > 0 && dot}
                {item.node}
              </Fragment>
            ))}
          </span>
          <MoreButton label={`More about where ${name} comes from`} open={open} onClick={() => setPinned((wasPinned) => !wasPinned)} />
          {open && (
            <div className={styles.details} role="group" aria-label={`About ${name}`} data-testid="bio-details">
              <div className={styles.name}>{name}</div>
              {/* SM-41: the short forms on the second line, in whole words. */}
              {stats && (
                <div className={styles.detail} data-testid="bio-season-text">
                  <span className={styles.label}>Season</span>
                  <span>{stats === 'none' ? `${NO_GAMES}.` : seasonText(stats)}</span>
                </div>
              )}
              {bioDetails(bio, season, today(), name).map((detail, i) => (
                <Fragment key={i}>
                  {/* SM-48: with his age, above the draft, so it is on the screen without scrolling. */}
                  {detail.label === 'Draft' && <KidsRow name={name} />}
                  <DetailRow detail={detail} />
                </Fragment>
              ))}
              <DetailRow detail={syncedDetail(bioSynced())} />
            </div>
          )}
        </div>
      )}
      {/* Always there, so his numbers landing moves nothing. */}
      <p className={styles.season} title={stats && stats !== 'none' ? seasonText(stats) : undefined} data-testid="bio-season">
        {stats === 'none' && NO_GAMES}
        {stats &&
          stats !== 'none' &&
          seasonGroups(stats).map((group) => (
            <span key={group[0]} className={styles.group}>
              {group.map((part, i) => (
                <Fragment key={part}>
                  {i > 0 && dot}
                  <span>{part}</span>
                </Fragment>
              ))}
            </span>
          ))}
      </p>
    </div>
  )
}
