import { useEffect, useRef, useState, type MouseEvent, type Ref } from 'react'

import { isLeaders } from '../../domain/availability'
import { bioPlayer } from '../../domain/bio'
import { pictureFor, pictureSlot } from '../../domain/face'
import { PLAYERS } from '../../domain/data/players'
import { buildQuestion, isReady, questionParts, tooManyFilters, type QueryState, type SwapKind } from '../../domain/query'
import { shareContent } from '../../domain/share'
import { statmuseUrl } from '../../domain/slug'
import { lineTeam } from '../../domain/teamInfo'
import { WHITEBOARD_COPIED, WHITEBOARD_OFF, whiteboardPaste } from '../../domain/whiteboard'
import { copyText, selectContents } from '../../lib/clipboard'
import { canShare, share } from '../../lib/share'
import { PHONE_QUERY, useMediaQuery } from '../../lib/useMediaQuery'
import { PlayerCard } from '../bio/PlayerCard'
import { TeamLine } from '../bio/TeamLine'
import { useBio } from '../bio/useBio'
import { SiteLinks } from '../sites/SiteLinks'
import styles from './QuestionCard.module.css'
import { QuestionPicture } from './QuestionPicture'
import { SwapButtons } from './SwapButtons'
import { useFaces } from './useFaces'

interface Props {
  query: QueryState
  /** Lets the page "press" Ask from the keyboard (Enter, Ctrl+Enter). */
  askRef: Ref<HTMLAnchorElement>
  /** Called when the question is sent, so it can be saved to Recent. */
  onAsk: () => void
  /** Called when Ask is pressed without a player (or team). */
  onMissingSubject: () => void
  onClear: () => void
  /** Swaps the Player box with the Vs player, or with the one With player (SM-30). */
  onSwap: (kind: SwapKind) => void
  /** SM-24: the team in the background line was clicked: show its leaders. */
  onPickTeam: (team: string) => void
}

const TOAST_MS = 1800
/** The whiteboard line says what to do next: a little more time to read it. */
const NOTE_MS = 4000

/** The hero: the question as a sentence, its exact URL, and the actions. */
export function QuestionCard({ query, askRef, onAsk, onMissingSubject, onClear, onSwap, onPickTeam }: Props) {
  const ready = isReady(query)
  const question = buildQuestion(query)
  const url = statmuseUrl(question)
  // The roster player whose card stands right of the question (SM-51).
  const bioName = bioPlayer(query, PLAYERS)
  // SM-45: or the team whose record and coach stand there.
  const team = lineTeam(query)
  const urlElement = useRef<HTMLDivElement>(null)
  const [toast, setToast] = useState('')
  // SM-12: the text the whiteboard reads; null when its card can't draw this question.
  const espn = useBio(bioName)?.espn ?? null
  const paste = whiteboardPaste(query, espn)
  // SM-21: the player's photo and shirt number (or, for Team leaders, the team's logo).
  const picture = pictureFor(query, bioName, useFaces(bioName !== null))
  // A logo's room beside the question is kept from the first paint, so nothing re-wraps when it lands.
  const slot = pictureSlot(query, null)
  // Its message sits under the buttons, by the button pressed: too long for the corner on a phone.
  const [note, setNote] = useState('')
  // SM-15: on a phone with a share menu, one Share button replaces the two copy buttons.
  const phone = useMediaQuery(PHONE_QUERY)
  const withShare = phone && canShare()

  // Clear the toast a moment after it appears; a new toast restarts the timer.
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(''), TOAST_MS)
    return () => clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (!note) return
    const timer = setTimeout(() => setNote(''), NOTE_MS)
    return () => clearTimeout(timer)
  }, [note])

  async function copy(text: string, what: string) {
    if (await copyText(text)) {
      setToast(`${what} copied`)
    } else {
      if (urlElement.current) selectContents(urlElement.current)
      setToast('Press Ctrl/Cmd+C to copy')
    }
  }

  async function putOnWhiteboard() {
    if (!paste) setNote(WHITEBOARD_OFF)
    else setNote((await copyText(paste)) ? WHITEBOARD_COPIED : "Copying didn't work. Try again.")
  }

  async function shareQuestion() {
    const content = shareContent(query)
    if (!content) return
    // Closing the menu without sharing is fine: nothing to say.
    if ((await share(content)) === 'failed') setToast("Sharing didn't work")
  }

  function handleAsk(event: MouseEvent<HTMLAnchorElement>) {
    if (!ready) {
      event.preventDefault()
      onMissingSubject()
      return
    }
    // No preventDefault: the browser follows the link in a new tab as usual.
    onAsk()
  }

  return (
    <section className={`${styles.card} ${slot ? styles.withPicture : ''} ${bioName ? styles.withPlayer : ''}`} aria-labelledby="question-label">
      <div className={styles.zone}>
        <div id="question-label" className={styles.label}>
          Your question
        </div>
        <p className={styles.text} data-testid="question" aria-live="polite">
          {slot && <span className={styles.pictureRoom} aria-hidden="true" />}
          {questionParts(query).map((part, i) => (
            <span key={i}>
              {i > 0 && ' '}
              {part.isSubject ? (
                ready ? (
                  <b className={styles.subject}>{part.text}</b>
                ) : (
                  <span className={styles.placeholder}>{isLeaders(query) ? 'Pick a team' : 'Pick a player'}</span>
                )
              ) : (
                part.text
              )}
            </span>
          ))}
        </p>
        <div ref={urlElement} className={styles.url} title={ready ? url : undefined} data-testid="question-url">
          {ready ? url : 'statmuse.com/nba/ask/…'}
        </div>
        {tooManyFilters(query) && (
          <p className={styles.warning} data-testid="filter-warning">
            StatMuse may not understand this many filters.
          </p>
        )}
        <div className={styles.actions} data-testid="actions">
          {/* A real link (not window.open) so middle-click, "copy link" and
              screen readers all treat it as the link it is. */}
          <a
            ref={askRef}
            className={`${styles.button} ${styles.primary}`}
            href={ready ? url : '#'}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={!ready}
            title="Ctrl+Enter (Cmd+Enter on Mac)"
            onClick={handleAsk}
          >
            Ask StatMuse <span aria-hidden="true">↗</span>
          </a>
          {withShare ? (
            <button type="button" className={styles.button} aria-disabled={!ready} onClick={() => ready && void shareQuestion()}>
              Share
            </button>
          ) : (
            <>
              <button
                type="button"
                className={styles.button}
                aria-disabled={!ready}
                onClick={() => ready && void copy(question, 'Question')}
              >
                Copy question
              </button>
              <button
                type="button"
                className={styles.button}
                aria-disabled={!ready}
                onClick={() => ready && void copy(url, 'Link')}
              >
                Copy link
              </button>
            </>
          )}
          {/* SM-12: off (but still pressable, to say why) when the card can't draw it. */}
          <button
            type="button"
            className={styles.button}
            aria-disabled={!ready || !paste}
            title={ready && !paste ? WHITEBOARD_OFF : 'Copies this for the whiteboard: paste it there to make a live stat card.'}
            onClick={() => ready && void putOnWhiteboard()}
          >
            Put on whiteboard
          </button>
          <button type="button" className={styles.button} onClick={onClear}>
            Clear all
          </button>
          {/* Only rendered with two players to swap: hidden, not disabled. */}
          <SwapButtons query={query} phone={phone} onSwap={onSwap} />
          {team && <TeamLine key={team} team={team} />}
        </div>
        <p className={styles.note} role="status" data-testid="whiteboard-note">
          {note}
        </p>
        {/* In the top corner, out of the layout: it never moves a button. */}
        <span className={styles.toast} role="status">
          {toast}
        </span>
      </div>
      {/* key: a new player starts with the details closed. */}
      {bioName && <PlayerCard key={bioName} name={bioName} picture={picture} onPickTeam={onPickTeam} />}
      <div className={styles.sites}>
        <SiteLinks query={query} />
      </div>
      {!bioName && picture && <QuestionPicture key={picture.src ?? picture.alt} picture={picture} />}
    </section>
  )
}
