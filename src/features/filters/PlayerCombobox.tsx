import { useMemo, useState, type KeyboardEvent } from 'react'

import { PLAYERS } from '../../domain/data/players'
import { findPlayers, highlightRange } from '../../domain/playerSearch'
import { findSubjects, type SubjectHit } from '../../domain/subjectSearch'
import { exactTeam } from '../../domain/teamSearch'
import { isQuiet } from '../../lib/quietFocus'
import styles from './Filters.module.css'
import { SuggestionList } from './SuggestionList'
import { flatten, recentGroups, type Recents, type SuggestionGroup } from './suggestions'

interface Props {
  id: string
  value: string
  onChange: (player: string) => void
  placeholder?: string
  /** Accessible name of the suggestion list. */
  listLabel?: string
  /** Small print under the box; omitted when not given. */
  hint?: string
  /** Enter with a player already chosen: send the question. */
  onSubmit: () => void
  /** When given, the empty box lists these instead of nothing. */
  recents?: Recents
  /** The main box of the page is bigger than the filter boxes. */
  large?: boolean
  /** Also suggest teams (the Player box: a team there asks for team stats). */
  withTeams?: boolean
  /**
   * Several names (SM-23, inside a NameBox): `value` is only what is being
   * typed, and a picked name (a suggestion, Enter, or leaving the box with a
   * name typed) goes to `onPick` instead.
   */
  onPick?: (name: string) => void
  /** Names already picked: not suggested again. */
  exclude?: readonly string[]
  /** The box is full (the NameBox shows this message under it): no placeholder, no typing. */
  full?: string
  /** Backspace in an empty box (removes the last picked name). */
  onBackspaceEmpty?: () => void
}

/**
 * A text box with suggestions (the ARIA "combobox" pattern): focus stays in
 * the input while arrow keys move a highlight through the list, and
 * aria-activedescendant tells screen readers which option is highlighted.
 * Any typed name is accepted; the list only helps. Used for the player, the
 * opponent player and the teammate, so ids are derived from `id` to stay
 * unique.
 *
 * The list has two states. Empty box: recent players and recent searches (if
 * `recents` is given). One letter typed: the normal name suggestions.
 */
export function PlayerCombobox({
  id,
  value,
  onChange,
  onSubmit,
  placeholder = 'Type any player…',
  listLabel = 'Players',
  hint,
  recents,
  large = false,
  withTeams = false,
  onPick,
  exclude = [],
  full,
  onBackspaceEmpty,
}: Props) {
  const listId = `${id}-suggestions`
  const optionId = (i: number) => `${id}-option-${i}`
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const hits: SubjectHit[] = useMemo(
    () =>
      withTeams
        ? findSubjects(PLAYERS, value)
        : findPlayers(PLAYERS, value)
            .filter((name) => !exclude.includes(name))
            .map((name) => ({ name, kind: 'player' as const })),
    [value, withTeams, exclude],
  )
  const isEmpty = value === ''
  // A full player name, or (when teams count) a full team nickname.
  const isKnown = PLAYERS.includes(value) || (withTeams && exactTeam(value) === value)

  function show() {
    if (full) return
    setOpen(true)
    setActive(-1)
  }

  function close() {
    setOpen(false)
    setActive(-1)
  }

  function pick(name: string) {
    if (onPick) {
      onPick(name)
      onChange('')
    } else onChange(name)
    close()
  }

  const groups: SuggestionGroup[] = isEmpty
    ? recents
      ? recentGroups(recents, pick, close)
      : []
    : [
        {
          items: hits.map(({ name, kind }) => ({
            key: `${kind}:${name}`,
            label: (
              <>
                <Highlighted name={name} typed={value} />
                {/* aria-hidden: the option's accessible name stays the team name. */}
                {kind === 'team' && (
                  <span className={styles.kindTag} aria-hidden="true">
                    Team
                  </span>
                )}
              </>
            ),
            pick: () => pick(name),
          })),
        },
      ]
  const items = flatten(groups)

  // Nothing to suggest, or the only suggestion is exactly what's typed.
  const showList = open && items.length > 0 && !(hits.length === 1 && hits[0]?.name === value)

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // Ctrl/Cmd+Enter is the page-wide "Ask" shortcut (see App).
    if (event.ctrlKey || event.metaKey) return
    if (event.key === 'Backspace' && value === '' && onBackspaceEmpty) {
      onBackspaceEmpty()
    } else if (event.key === 'ArrowDown' && !open) {
      event.preventDefault()
      show()
    } else if (event.key === 'ArrowDown' && showList) {
      event.preventDefault()
      setActive((i) => (i + 1) % items.length)
    } else if (event.key === 'ArrowUp' && showList) {
      event.preventDefault()
      setActive((i) => (i < 0 ? items.length - 1 : (i - 1 + items.length) % items.length))
    } else if (event.key === 'Escape') {
      close()
    } else if (event.key === 'Enter') {
      event.preventDefault()
      const highlighted = items[active]
      const first = hits[0]
      if (showList && highlighted) highlighted.pick()
      // Typed part of a name and pressed Enter: take the best suggestion.
      else if (showList && first && !isKnown) pick(first.name)
      // Several names: a typed name is added first; Enter again asks.
      else if (onPick && value.trim()) pick(value.trim())
      else if (onPick || value.trim()) onSubmit()
    }
  }

  return (
    <div className={styles.player}>
      <div className={styles.inputWrap}>
        <input
          id={id}
          type="text"
          className={`${styles.playerInput} ${large ? styles.large : ''} ${onPick ? styles.inBox : ''}`}
          placeholder={full ? '' : placeholder}
          readOnly={full !== undefined}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
          autoComplete="off"
          spellCheck={false}
          // SM-19, phone keyboards: a capital for each word, no autocorrect on names, Enter says "Done".
          autoCapitalize="words"
          autoCorrect="off"
          enterKeyHint="done"
          value={value}
          onChange={(event) => {
            onChange(event.target.value)
            show()
          }}
          onFocus={(event) => {
            if (!isQuiet(event.target)) show()
          }}
          // Already in the box with the list closed (the page just opened): a click opens it.
          onClick={() => {
            if (!open) show()
          }}
          onBlur={() => {
            // Several names: a name typed and left in the box is kept.
            if (onPick && value.trim()) pick(value.trim())
            else close()
          }}
          onKeyDown={handleKeyDown}
        />
        <SuggestionList id={listId} label={listLabel} groups={groups} active={active} optionId={optionId} hidden={!showList} />
      </div>
      {hint && <div className={styles.hint}>{hint}</div>}
    </div>
  )
}

function Highlighted({ name, typed }: { name: string; typed: string }) {
  const range = highlightRange(name, typed)
  if (!range) return <>{name}</>
  const [start, end] = range
  return (
    <>
      {name.slice(0, start)}
      <mark>{name.slice(start, end)}</mark>
      {name.slice(end)}
    </>
  )
}
