/**
 * SM-35: puts the cursor in a box without its list dropping open. A box that
 * opens its list on focus asks `isQuiet(box)` first. The quiet ends with the
 * first press or key on the page, not right after `focus()`: in a tab opened
 * in the background the browser only reports the focus when the tab is shown.
 */

/** A computer: a mouse (or touchpad) is the main pointer. A phone or tablet would throw its keyboard up. */
export const MOUSE_QUERY = '(pointer: fine)'

let quietBox: HTMLElement | null = null

function endQuiet(): void {
  quietBox = null
  window.removeEventListener('pointerdown', endQuiet, true)
  window.removeEventListener('keydown', endQuiet, true)
}

export function focusQuietly(box: HTMLElement | null): void {
  if (!box) return
  quietBox = box
  window.addEventListener('pointerdown', endQuiet, true)
  window.addEventListener('keydown', endQuiet, true)
  // The page opens at its top, also in a narrow window where the box is lower down.
  box.focus({ preventScroll: true })
}

export const isQuiet = (box: HTMLElement): boolean => box === quietBox
