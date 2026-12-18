import type { ReactNode } from 'react'

import { goToPlace, PLACES } from '../../domain/nav'
import type { Mode, QueryState } from '../../domain/query'
import styles from './Header.module.css'

interface Props {
  query: QueryState
  /** Jumps to another place. */
  onGo: (query: QueryState) => void
  /** Small tools at the right end (the defaults gear). */
  end?: ReactNode
  /** SM-18, phones: shows a Recent button left of the tools; a tap jumps down to the Recent list. */
  onRecent?: () => void
  /** SM-34: on another page (History); no place is marked, and each one goes back to the builder. */
  away?: boolean
}

/** One small picture per place, drawn in the text colour. */
const ICONS: Record<Mode, ReactNode> = {
  // One person.
  player: (
    <>
      <circle cx="8" cy="4.6" r="2.6" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M2.8 14c.4-3 2.4-4.6 5.2-4.6s4.8 1.6 5.2 4.6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </>
  ),
  // A winners' podium: first place in the middle.
  leaders: <path d="M1.8 14V9.5h4V14M5.8 14V5h4.4v9M10.2 14V7.5h4V14M1 14h14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />,
}

/**
 * The header: the places, and the small tools on the right, on one line. Always at the top, always the same height, on every
 * screen; the rows under it scroll away.
 */
export function Header({ query, onGo, end, onRecent, away = false }: Props) {
  return (
    <header className={styles.header} data-testid="top-bar">
      <h1 className="visually-hidden">StatMuse Builder</h1>
      <nav className={styles.places} aria-label="Places" data-testid="where-tabs">
        {PLACES.map((place) => {
          const on = !away && place.mode === query.mode
          return (
            <button
              key={place.mode}
              type="button"
              className={styles.place}
              aria-current={on ? 'page' : undefined}
              title={place.tip}
              data-testid={`where-${place.mode}`}
              onClick={() => !on && onGo(goToPlace(query, place.mode))}
            >
              <svg className={styles.placeIcon} viewBox="0 0 16 16" aria-hidden="true">
                {ICONS[place.mode]}
              </svg>
              {/* data-text reserves the bold width, so picking a place moves nothing. */}
              <span className={styles.placeLabel} data-text={place.label}>
                {place.label}
              </span>
            </button>
          )
        })}
      </nav>
      <span className={styles.end}>
        {onRecent && (
          <button type="button" className={`${styles.place} ${styles.recent}`} title="Your Recent and Pinned questions" data-testid="go-recent" onClick={onRecent}>
            {/* A clock. */}
            <svg className={styles.placeIcon} viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8 4.6V8l2.4 1.6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className={styles.placeLabel}>Recent</span>
          </button>
        )}
        {end}
      </span>
    </header>
  )
}
