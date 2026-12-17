import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'

import { swapChoices, type QueryState, type SwapKind } from '../../domain/query'
import { useDismiss } from '../../lib/useDismiss'
import cardStyles from './QuestionCard.module.css'
import styles from './SwapButtons.module.css'

interface Props {
  query: QueryState
  phone: boolean
  onSwap: (kind: SwapKind) => void
}

const tip = (label: string) => `Swap the two players: ask about ${label}.`

/**
 * The swap buttons, after Clear all (SM-30). Each says what you get:
 * "⇄ Devin Booker vs Luka Doncic" (the Vs player), "⇄ Ja Morant with Deni
 * Avdija" (the one With player). Only shown when there is something to swap.
 *
 * With both, and the action row too narrow for both on one line, they share
 * one "⇄ Swap" button that opens the two choices. On a phone that one button
 * is always used, also for a single swap: it opens the named choice. The
 * row is measured before the browser paints, so it never flickers.
 */
export function SwapButtons({ query, phone, onSwap }: Props) {
  const choices = swapChoices(query)
  const key = choices.map((c) => c.label).join('|')
  // The labels the row was too narrow for; a new pair (or a resize) measures again.
  const [tooWideFor, setTooWideFor] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const first = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLSpanElement>(null)
  const list = useRef<HTMLSpanElement>(null)
  const both = choices.length === 2
  // A phone always gets the one button: a name on it would take the action rows from two to three (SM-15).
  const shared = phone || (both && tooWideFor === key)

  useLayoutEffect(() => {
    if (!both || shared || !first.current) return
    const row = first.current.parentElement
    if (!row) return
    const tops = new Set([...row.querySelectorAll(':scope > a, :scope > button')].map((el) => Math.round(el.getBoundingClientRect().top)))
    if (tops.size > 1) setTooWideFor(key)
  }, [both, shared, key])

  useEffect(() => {
    if (!both) return
    const remeasure = () => setTooWideFor(null)
    window.addEventListener('resize', remeasure)
    return () => window.removeEventListener('resize', remeasure)
  }, [both])

  // The open choices stay inside the card: moved left as far as they stick out on the right.
  useLayoutEffect(() => {
    const el = list.current
    if (!open || !el) return
    el.style.left = '0px'
    // Inside the question card, so nothing scrolls sideways.
    const bounds = (el.closest('section') ?? document.documentElement).getBoundingClientRect()
    const box = el.getBoundingClientRect()
    const over = box.right - bounds.right
    if (over > 0) el.style.left = `${-Math.min(over, box.left - bounds.left)}px`
  }, [open])

  const close = useCallback(() => setOpen(false), [])
  useDismiss(open, menu, close)

  if (choices.length === 0) return null

  if (!shared) {
    return choices.map((choice, i) => (
      <button
        key={choice.kind}
        ref={i === 0 ? first : undefined}
        type="button"
        className={cardStyles.button}
        title={tip(choice.label)}
        data-testid={`swap-${choice.kind}`}
        onClick={() => onSwap(choice.kind)}
      >
        <span aria-hidden="true">⇄</span> {choice.label}
      </button>
    ))
  }

  return (
    <span ref={menu} className={styles.holder}>
      <button
        type="button"
        className={cardStyles.button}
        aria-expanded={open}
        aria-haspopup="true"
        title={both ? "Swap two players: pick which" : tip(choices[0]!.label)}
        data-testid="swap-menu"
        onClick={() => setOpen((o) => !o)}
      >
        <span aria-hidden="true">⇄</span> Swap
      </button>
      {open && (
        <span ref={list} className={styles.menu} role="group" aria-label="Swap which players">
          {choices.map((choice) => (
            <button
              key={choice.kind}
              type="button"
              className={styles.choice}
              title={tip(choice.label)}
              data-testid={`swap-${choice.kind}`}
              onClick={() => {
                setOpen(false)
                onSwap(choice.kind)
              }}
            >
              <span aria-hidden="true">⇄</span> {choice.label}
            </button>
          ))}
        </span>
      )}
    </span>
  )
}
