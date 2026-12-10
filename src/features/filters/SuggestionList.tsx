import { useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'

import styles from './Filters.module.css'
import type { SuggestionGroup } from './suggestions'

interface Props {
  id: string
  /** Accessible name of the whole list. */
  label: string
  groups: readonly SuggestionGroup[]
  /** Index of the highlighted item, counting across all groups; -1 = none. */
  active: number
  optionId: (index: number) => string
  hidden: boolean
  /** Shown when there are no items at all. */
  emptyText?: string
}

/**
 * The dropdown under a combobox. Items can be split into labelled groups;
 * the highlight index still counts straight through them, so the keyboard
 * code in the comboboxes does not need to know about groups.
 *
 * The list floats over the page (position: fixed), placed from its box's
 * position on screen, always under the box. Inside the scrolling builder column a plain absolute
 * list would make that column taller and get clipped by its edge instead.
 */
export function SuggestionList({ id, label, groups, active, optionId, hidden, emptyText }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const place = useFloatingPlace(ref, hidden)
  let index = 0
  const isEmpty = groups.every((group) => group.items.length === 0)
  return (
    <div ref={ref} id={id} className={styles.suggestions} style={place} role="listbox" aria-label={label} hidden={hidden}>
      {groups.map((group, g) => (
        <div key={group.label ?? g} role="group" aria-label={group.label} data-testid={group.label ? 'suggestion-group' : undefined}>
          {group.label && (
            <div className={styles.groupLabel} aria-hidden="true">
              {group.label}
            </div>
          )}
          {group.items.map((item) => {
            const i = index++
            return (
              <div
                key={item.key}
                id={optionId(i)}
                className={styles.option}
                role="option"
                aria-selected={i === active}
                // mousedown + preventDefault keeps focus in the input, so its
                // blur handler doesn't close the list before the pick lands.
                onMouseDown={(event) => {
                  event.preventDefault()
                  item.pick()
                }}
              >
                {item.label}
              </div>
            )
          })}
        </div>
      ))}
      {isEmpty && emptyText && <div className={styles.emptyOption}>{emptyText}</div>}
    </div>
  )
}

/**
 * Where the open list goes: always right under the box it belongs to (the
 * list's parent), never over it (SM-10). --room is the space left between the
 * box and the bottom of the window; CSS caps the list's height with it, so
 * with little room (a phone with its keyboard open) the list gets shorter and
 * scrolls. "The window" is the visual viewport: on a phone, the part above
 * the keyboard.
 *
 * The box is re-measured on every frame while the list is open, so the list
 * follows it whatever moves it: a scroll, a resize, the keyboard, or the page
 * changing above it as you type. It only re-renders when a number changes.
 */
function useFloatingPlace(ref: RefObject<HTMLDivElement | null>, hidden: boolean): CSSProperties | undefined {
  const [place, setPlace] = useState<CSSProperties>()

  useLayoutEffect(() => {
    const anchor = ref.current?.parentElement
    if (hidden || !anchor) return
    let last = ''
    let frame = 0
    function measure() {
      const box = anchor!.getBoundingClientRect()
      const view = window.visualViewport
      const viewBottom = (view?.offsetTop ?? 0) + (view?.height ?? window.innerHeight)
      const room = Math.max(0, Math.floor(viewBottom - box.bottom))
      const key = `${box.left} ${box.width} ${box.bottom} ${room}`
      if (key !== last) {
        last = key
        setPlace({ left: box.left, width: box.width, top: box.bottom, ['--room' as string]: `${room}px` })
      }
      frame = requestAnimationFrame(measure)
    }
    measure()
    return () => cancelAnimationFrame(frame)
  }, [ref, hidden])

  return hidden ? undefined : place
}
