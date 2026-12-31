import { useState } from 'react'

import { KIDS_CHOICES, kidsAnswer, kidsSearchUrl, markKids, parseKids, type KidsAnswer } from '../../domain/kids'
import { readJson, writeJson } from '../../lib/storage'
import styles from './BioLine.module.css'

export const KIDS_STORAGE_KEY = 'smb.kids'

/** The "Kids" row of a player's box (SM-48): yes, no or "?", saved on the click, and a search for the answer. */
export function KidsRow({ name }: { name: string }) {
  const [kids, setKids] = useState(() => parseKids(readJson(KIDS_STORAGE_KEY)))
  const answer = kidsAnswer(kids, name)

  function mark(next: KidsAnswer | null) {
    // Read again first: another tab may have marked other players meanwhile.
    const marked = markKids(parseKids(readJson(KIDS_STORAGE_KEY)), name, next)
    setKids(marked)
    writeJson(KIDS_STORAGE_KEY, marked)
  }

  return (
    <div className={`${styles.detail} ${styles.kids}`} data-testid="bio-kids">
      <span className={styles.label}>Kids</span>
      <span className={styles.kidsControl}>
        <span className={styles.choices} role="group" aria-label={`Does ${name} have kids?`}>
          {KIDS_CHOICES.map((choice) => (
            <button key={choice.text} type="button" className={styles.choice} aria-pressed={choice.answer === answer} title={choice.title} onClick={() => mark(choice.answer)}>
              {choice.text}
            </button>
          ))}
        </span>
        <a className={styles.detailLink} href={kidsSearchUrl(name)} target="_blank" rel="noopener noreferrer" title={`Search Google for "${name} children"`}>
          search <span aria-hidden="true">↗</span>
        </a>
      </span>
    </div>
  )
}
