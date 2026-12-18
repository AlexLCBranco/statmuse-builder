import type { QueryState } from '../../domain/query'
import { canPin, MAX_RECENT, type Saved } from '../../domain/recent'
import { PinButton, RemoveButton, SearchRow, UnpinButton } from './SearchRow'
import styles from './RecentList.module.css'

interface Props {
  saved: Saved
  onEdit: (query: QueryState) => void
  onRemove: (index: number) => void
  onPin: (question: string) => void
  onUnpin: (question: string) => void
  /** SM-34: opens the History page (every kept search). */
  onViewMore: () => void
}

/** Pinned favorites (when there are any) above the rolling Recent list (its newest 12). */
export function RecentList({ saved, onEdit, onRemove, onPin, onUnpin, onViewMore }: Props) {
  const pinFull = !canPin(saved)

  return (
    <aside className={styles.recent}>
      {saved.pinned.length > 0 && (
        <section aria-labelledby="pinned-heading">
          <h2 id="pinned-heading" className={styles.heading}>
            Pinned
          </h2>
          <ul className={styles.list} data-testid="pinned">
            {saved.pinned.map((entry) => (
              <SearchRow key={entry.question} entry={entry} onEdit={onEdit}>
                <UnpinButton question={entry.question} onUnpin={onUnpin} />
              </SearchRow>
            ))}
          </ul>
        </section>
      )}

      {/* SM-18: on a phone, room under it, so the header's Recent button can bring its heading to the top. */}
      <section aria-labelledby="recent-heading" className={saved.recent.length + saved.pinned.length > 0 ? styles.jumpTarget : undefined}>
        <h2 id="recent-heading" className={styles.heading}>
          Recent
        </h2>
        <ul className={styles.list} data-testid="recent">
          {saved.recent.length === 0 && <li className={styles.empty}>Questions you send to StatMuse show up here.</li>}
          {saved.recent.slice(0, MAX_RECENT).map((entry, i) => (
            <SearchRow key={entry.question} entry={entry} onEdit={onEdit}>
              <PinButton question={entry.question} full={pinFull} onPin={onPin} />
              <RemoveButton question={entry.question} onRemove={() => onRemove(i)} />
            </SearchRow>
          ))}
        </ul>
        {saved.recent.length > 0 && (
          <button type="button" className={styles.more} onClick={onViewMore}>
            View more
          </button>
        )}
      </section>
    </aside>
  )
}
