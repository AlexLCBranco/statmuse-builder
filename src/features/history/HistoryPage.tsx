import { useState } from 'react'

import { historyCount, historyDays } from '../../domain/history'
import type { QueryState } from '../../domain/query'
import { canPin, type Saved } from '../../domain/recent'
import { PinButton, RemoveButton, SearchRow, UnpinButton } from '../recent/SearchRow'
import styles from './HistoryPage.module.css'

interface Props {
  saved: Saved
  onBack: () => void
  onEdit: (query: QueryState) => void
  onRemove: (question: string) => void
  onPin: (question: string) => void
  onUnpin: (question: string) => void
}

/**
 * SM-34: every kept search, newest first, grouped by day, with a filter on
 * top. The rows are Recent's rows: a click on the question asks StatMuse,
 * ☆ pins, ★ unpins, ✕ forgets, Edit opens it in the builder.
 */
export function HistoryPage({ saved, onBack, onEdit, onRemove, onPin, onUnpin }: Props) {
  const [filter, setFilter] = useState('')
  // "Today" is the day the page was opened.
  const [now] = useState(() => Date.now())
  const days = historyDays(saved, filter, now)
  const total = saved.recent.length + saved.pinned.length
  const pinFull = !canPin(saved)

  return (
    <main className={styles.page} aria-labelledby="history-heading" data-testid="history">
      <div className={styles.column}>
        <div className={styles.top}>
          <button type="button" className={styles.back} onClick={onBack}>
            ← Back
          </button>
          <h2 id="history-heading" className={styles.heading}>
            History
          </h2>
        </div>
        <p className={styles.count} data-testid="history-count">
          {historyCount(saved)}
        </p>
        {total > 0 && (
          <input
            type="search"
            className={styles.filter}
            aria-label="Filter your searches"
            placeholder="Type a player, a team or a word"
            autoCapitalize="none"
            autoCorrect="off"
            enterKeyHint="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        )}

        {total === 0 && <p className={styles.empty}>No searches yet.</p>}
        {total > 0 && days.length === 0 && <p className={styles.empty}>Nothing matches '{filter.trim()}'.</p>}
        {days.map((day) => (
          <section key={day.label} aria-label={day.label} className={styles.day}>
            <h3 className={styles.dayHeading}>{day.label}</h3>
            <ul className={styles.list}>
              {day.rows.map(({ entry, pinned }) => (
                <SearchRow key={entry.question} entry={entry} onEdit={onEdit}>
                  {pinned ? (
                    <UnpinButton question={entry.question} onUnpin={onUnpin} />
                  ) : (
                    <>
                      <PinButton question={entry.question} full={pinFull} onPin={onPin} />
                      <RemoveButton question={entry.question} onRemove={() => onRemove(entry.question)} />
                    </>
                  )}
                </SearchRow>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  )
}
