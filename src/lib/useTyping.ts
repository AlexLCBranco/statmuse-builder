import { useEffect, useState } from 'react'

/** A box that brings up the phone's keyboard (not a checkbox, button or the like). */
function opensKeyboard(element: Element | null): boolean {
  if (element instanceof HTMLTextAreaElement) return true
  if (!(element instanceof HTMLInputElement)) return false
  return !['button', 'checkbox', 'radio', 'range', 'color', 'file', 'submit', 'reset', 'image'].includes(element.type)
}

/**
 * Whether a text box has the focus, which on a phone means its keyboard is
 * open. A page cannot ask the phone whether the keyboard is up, but the
 * keyboard is up exactly while a text box has the focus.
 */
export function useTyping(): boolean {
  const [typing, setTyping] = useState(() => opensKeyboard(document.activeElement))
  useEffect(() => {
    // focusout fires before the next box gets the focus: read the result a beat later.
    const update = () => setTimeout(() => setTyping(opensKeyboard(document.activeElement)))
    document.addEventListener('focusin', update)
    document.addEventListener('focusout', update)
    return () => {
      document.removeEventListener('focusin', update)
      document.removeEventListener('focusout', update)
    }
  }, [])
  return typing
}
