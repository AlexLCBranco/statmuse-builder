import type { ReactNode } from 'react'

import { addName, MAX_NAMES, removeName } from '../../domain/query'
import styles from './Filters.module.css'

/** What the box says when it holds MAX_NAMES (StatMuse answered 3 well; see query.ts). */
export const FULL_TEXT = `${MAX_NAMES} is the most StatMuse answers well`

/** What NameBox hands its text box: how to add, what to hide, when it's full. */
export interface NameInput {
  onPick: (name: string) => void
  exclude: readonly string[]
  full: string | undefined
  onBackspaceEmpty: () => void
}

interface Props {
  /** The box's row name ("Without"), for the chips' button names. */
  label: string
  names: readonly string[]
  onChange: (names: string[]) => void
  /** The text box (a PlayerCombobox or TeamCombobox), given what it needs. */
  children: (input: NameInput) => ReactNode
}

/**
 * A box that holds several names (SM-23): each picked name is a chip with
 * its own ✕, and the text box after them adds the next one. Backspace in an
 * empty text box removes the last chip. The chips wrap, so the box grows
 * taller instead of wider. When full, the text box shrinks to a small space
 * after the chips (Backspace still works there) and the line under the box
 * says why it takes no more.
 */
export function NameBox({ label, names, onChange, children }: Props) {
  const full = names.length >= MAX_NAMES
  return (
    <>
    <div
      className={styles.nameBox}
      data-testid="name-box"
      // A click on the box's empty space goes to its text box.
      onMouseDown={(event) => {
        if (event.target !== event.currentTarget) return
        event.preventDefault()
        event.currentTarget.querySelector('input')?.focus()
      }}
    >
      {names.length > 0 && (
        <ul className={styles.nameChips} aria-label={`Picked for ${label}`}>
          {names.map((name, i) => (
            <li key={name} className={styles.nameChip}>
              <span>{name}</span>
              <button
                type="button"
                className={styles.nameChipRemove}
                aria-label={`Remove ${name}`}
                title={`Remove ${name}`}
                onClick={() => onChange(removeName(names, i))}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className={`${styles.nameInput} ${full ? styles.nameInputFull : ''}`}>
        {children({
          onPick: (name) => onChange(addName(names, name)),
          exclude: names,
          full: full ? FULL_TEXT : undefined,
          onBackspaceEmpty: () => {
            if (names.length > 0) onChange(removeName(names, names.length - 1))
          },
        })}
      </div>
    </div>
    {/* Under the box, so the whole sentence shows however narrow the box is. */}
    {full && <div className={styles.fullNote}>{FULL_TEXT}</div>}
    </>
  )
}
