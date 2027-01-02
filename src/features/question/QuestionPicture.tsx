import { useState } from 'react'

import type { Picture } from '../../domain/face'
import styles from './QuestionCard.module.css'

/**
 * The team's (or the NBA's) logo in the question box's top-right corner
 * (SM-21); a player's photo is on his own card (SM-51). Placed out of the
 * layout, so it never moves a line or makes the box taller. `key` it by the
 * picture's address: a new team gets a fresh try at loading.
 */
export function QuestionPicture({ picture }: { picture: Picture }) {
  // A logo that fails to load (offline, blocked) is hidden, not shown broken.
  const [failed, setFailed] = useState(false)
  if (picture.src === null || failed) return null
  return (
    <div className={styles.picture} data-testid="question-picture">
      <img className={styles.logo} src={picture.src} alt={picture.alt} data-testid="question-photo" onError={() => setFailed(true)} />
    </div>
  )
}
