import { Fragment, useCallback, useRef, useState } from 'react'

import { bioAgeYear, bioDetails, bioSalary, bioTeam, syncedDetail, type BioDetail } from '../../domain/bio'
import type { Picture } from '../../domain/face'
import { contractUrl } from '../../domain/salaryswish'
import { NO_GAMES, seasonText, seasonTiles } from '../../domain/season'
import { useDismiss } from '../../lib/useDismiss'
import styles from './Bio.module.css'
import { KidsRow } from './KidsRow'
import { MoreButton } from './MoreButton'
import { bioSynced, salarySeason, useBio } from './useBio'
import { useSeasonStats } from './useSeasonStats'

interface Props {
  /** A roster player, spelled as the roster spells him. */
  name: string
  /** His photo and shirt number (SM-21); null while they load, or when ESPN has neither. */
  picture: Picture | null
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
 * The player's card, right of the question (SM-51): his photo, "#77 · LAL ·
 * 27", "9th year · $49.5M, 2 more yrs", and his minutes, points, rebounds and
 * assists a game this season. The team is a button (its leaders), the pay a
 * link (his whole contract). Everything else is in the box that opens when
 * the mouse is over the card or the "i" button is pressed (phones have no
 * hover). The card keeps its size while the data loads, so nothing jumps.
 */
export function PlayerCard({ name, picture, onPickTeam }: Props) {
  const bio = useBio(name)
  const season = salarySeason()
  const team = bio && bioTeam(bio)
  const pay = bio && bioSalary(bio, season)
  const contract = contractUrl(name)
  const ageYear = bio && bioAgeYear(bio, today(), season)
  const stats = useSeasonStats(bio?.espn, season)
  const [hover, setHover] = useState(false)
  const [pinned, setPinned] = useState(false)
  // A photo that fails to load (offline, blocked) is hidden, not shown broken.
  const [failed, setFailed] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const unpin = useCallback(() => setPinned(false), [])
  useDismiss(pinned, box, unpin)
  const open = hover || pinned

  const number = picture?.number
  const payText = pay && (pay.years ? `${pay.text}, ${pay.years}` : pay.text)
  const first = [
    number && (
      <span key="number" title="Shirt number" data-testid="shirt-number">
        {number}
      </span>
    ),
    team && (
      // SM-24: a click shows that team's leaders.
      <button
        key="team"
        type="button"
        className={styles.team}
        title={`Show the ${team.name} team leaders`}
        aria-label={`${team.code}: show the ${team.name} team leaders`}
        data-testid="bio-team"
        onClick={() => onPickTeam(team.name)}
      >
        {team.code}
      </button>
    ),
    ageYear?.age && (
      <span key="age" title={ageYear.ageText} data-testid="bio-age">
        {ageYear.age}
      </span>
    ),
  ]
  const second = [
    ageYear?.year && (
      <span key="year" title={ageYear.yearText} data-testid="bio-year">
        {ageYear.year}
      </span>
    ),
    pay &&
      // SM-43: a click opens his whole contract.
      (contract ? (
        <a key="pay" className={styles.link} href={contract} target="_blank" rel="noopener noreferrer" title={`${pay.title} Click to see his whole contract on Salary Swish.`} data-testid="bio-pay">
          {payText}
        </a>
      ) : (
        <span key="pay" title={pay.title} data-testid="bio-pay">
          {payText}
        </span>
      )),
  ]

  return (
    <div
      ref={box}
      className={styles.player}
      role="group"
      aria-label={name}
      data-testid="bio"
      // Only a real mouse hovers; a finger's "hover" would fight the button.
      onPointerEnter={(event) => event.pointerType === 'mouse' && setHover(true)}
      onPointerLeave={() => setHover(false)}
    >
      <div className={styles.photoRoom}>
        {picture?.src && !failed && <img className={styles.photo} src={picture.src} alt={picture.alt} data-testid="question-photo" onError={() => setFailed(true)} />}
      </div>
      {bio && <MoreButton label={`More about ${name}`} open={open} onClick={() => setPinned((wasPinned) => !wasPinned)} />}
      <div className={styles.facts} data-testid={bio ? 'bio-line' : undefined}>
        {[first, second].map((parts, row) => (
          <div key={row} className={styles.fact}>
            {bio &&
              parts.filter(Boolean).map((part, i) => (
                <Fragment key={i}>
                  {i > 0 && (
                    <span className={styles.dot} aria-hidden="true">
                      ·
                    </span>
                  )}
                  {part}
                </Fragment>
              ))}
          </div>
        ))}
      </div>
      {/* Always there, so his numbers landing moves nothing. */}
      {stats === 'none' ? (
        <p className={styles.noGames} data-testid="bio-season">
          {NO_GAMES}
        </p>
      ) : (
        <dl className={styles.tiles} title={stats ? seasonText(stats) : undefined} data-testid="bio-season">
          {seasonTiles(stats).map((tile) => (
            <div key={tile.label} className={styles.tile}>
              <dt>{tile.label}</dt>
              <dd>{tile.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {bio && open && (
        <div className={styles.details} role="group" aria-label={`About ${name}`} data-testid="bio-details">
          <div className={styles.name}>{name}</div>
          {/* SM-41: the card's short forms, in whole words. */}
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
  )
}
