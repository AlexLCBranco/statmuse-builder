import { useState } from 'react'

import type { Picture } from '../../domain/face'
import styles from './QuestionCard.module.css'

/**
 * The player's photo and shirt number, or the team's logo, in the question
 * box's top-right corner (SM-21). Placed out of the layout, so it never moves
 * a line or makes the box taller. `key` it by the picture's address: a new
 * player gets a fresh try at loading.
 */
export function QuestionPicture({ picture }: { picture: Picture }) {
  // A photo that fails to load (offline, blocked) is hidden, not shown broken.
  const [failed, setFailed] = useState(false)
  const showImage = picture.src !== null && !failed
  if (!showImage && !picture.number) return null
  return (
    <div className={styles.picture} data-testid="question-picture">
      {picture.number && (
        <span className={styles.number} data-testid="shirt-number" title="Shirt number">
          {picture.number}
        </span>
      )}
      {showImage && (
        <img
          className={picture.kind === 'player' ? styles.photo : styles.logo}
          src={picture.src!}
          alt={picture.alt}
          data-testid="question-photo"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  )
}
