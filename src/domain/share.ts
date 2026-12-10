import { buildQuestion, isReady, type QueryState } from './query'
import { statmuseUrl } from './slug'

/** What the phone's share menu gets (SM-15): the same fields as the browser's `ShareData`. */
export interface ShareContent {
  /** The question, as the card shows it. */
  text: string
  /** The StatMuse page that answers it, the same link Ask opens. */
  url: string
}

/** What to share for this question, or null while there is no player or team yet. */
export function shareContent(query: QueryState): ShareContent | null {
  if (!isReady(query)) return null
  const question = buildQuestion(query)
  return { text: question, url: statmuseUrl(question) }
}
