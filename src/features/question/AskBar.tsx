import { buildQuestion, type QueryState } from '../../domain/query'
import { statmuseUrl } from '../../domain/slug'
import styles from './AskBar.module.css'

interface Props {
  query: QueryState
  /** Called when the question is sent, so it can be saved to Recent. */
  onAsk: () => void
}

/**
 * SM-13, phones only: a slim bar at the bottom of the screen with the
 * question on one line and the Ask button, so Ask is always one tap away
 * while you scroll through the filters. The page only shows it once there is
 * a player or team, and hides it while the keyboard is up.
 */
export function AskBar({ query, onAsk }: Props) {
  const question = buildQuestion(query)
  return (
    <div className={styles.bar} role="region" aria-label="Ask bar" data-testid="ask-bar">
      <p className={styles.question} title={question}>
        {question}
      </p>
      {/* The same link as the card's Ask button. */}
      <a className={styles.ask} href={statmuseUrl(question)} target="_blank" rel="noopener noreferrer" onClick={onAsk}>
        Ask StatMuse <span aria-hidden="true">↗</span>
      </a>
    </div>
  )
}
