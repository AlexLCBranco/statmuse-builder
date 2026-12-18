import type { ReactNode } from 'react'

import type { QueryState } from '../../domain/query'
import { MAX_PINNED, type RecentSearch } from '../../domain/recent'
import { statmuseUrl } from '../../domain/slug'
import { TapTip } from '../tip/TapTip'
import styles from './RecentList.module.css'

/**
 * One saved search: the question (a click asks StatMuse again) and its
 * buttons, then Edit. Used by Recent, Pinned and the History page (SM-34),
 * so the three look and act the same.
 */
export function SearchRow({ entry, onEdit, children }: { entry: RecentSearch; onEdit: (query: QueryState) => void; children: ReactNode }) {
  return (
    <li className={styles.item}>
      <a className={styles.link} href={statmuseUrl(entry.question)} target="_blank" rel="noopener noreferrer">
        {entry.question}
      </a>
      <span className={styles.buttons}>
        {children}
        <button type="button" className={styles.button} onClick={() => onEdit(entry.query)}>
          Edit
        </button>
      </span>
    </li>
  )
}

/** ☆: moves the search to Pinned. When Pinned is full, a tap says why nothing happens (phones have no hover). */
export function PinButton({ question, full, onPin }: { question: string; full: boolean; onPin: (question: string) => void }) {
  return (
    <TapTip text={`Pinned is full (${MAX_PINNED})`}>
      {(toggle, tipId) => (
        <button
          type="button"
          className={styles.button}
          aria-label={`Pin “${question}”`}
          aria-disabled={full}
          aria-describedby={tipId}
          title={full ? `Pinned is full (${MAX_PINNED})` : 'Pin'}
          onClick={() => (full ? toggle() : onPin(question))}
        >
          ☆
        </button>
      )}
    </TapTip>
  )
}

/** ★: a pinned search; a click sends it back to Recent. */
export function UnpinButton({ question, onUnpin }: { question: string; onUnpin: (question: string) => void }) {
  return (
    <button
      type="button"
      className={`${styles.button} ${styles.starOn}`}
      aria-label={`Unpin “${question}”`}
      title="Unpin (back to Recent)"
      onClick={() => onUnpin(question)}
    >
      ★
    </button>
  )
}

/** ✕: forgets the search. */
export function RemoveButton({ question, onRemove }: { question: string; onRemove: () => void }) {
  return (
    <button type="button" className={styles.button} aria-label={`Remove “${question}”`} onClick={onRemove}>
      ✕
    </button>
  )
}
