import { useEffect, useRef, useState } from 'react'

import { HISTORY_HASH, isHistoryHash } from '../domain/history'

/**
 * SM-34: whether the History page is showing. It has its own address (the
 * builder's address plus "#history"), so Back returns to the builder and a
 * reload stays on the page.
 */
export function useHistoryPage() {
  const [open, setOpen] = useState(() => isHistoryHash(window.location.hash))
  // Opened from the builder in this tab: the page's Back can use the browser's Back.
  const openedHere = useRef(false)

  useEffect(() => {
    const onChange = () => setOpen(isHistoryHash(window.location.hash))
    window.addEventListener('popstate', onChange)
    window.addEventListener('hashchange', onChange)
    return () => {
      window.removeEventListener('popstate', onChange)
      window.removeEventListener('hashchange', onChange)
    }
  }, [])

  function show() {
    try {
      window.history.pushState(null, '', `${window.location.pathname}${window.location.search}${HISTORY_HASH}`)
      openedHere.current = true
    } catch {
      // Not in the address bar; the page still opens.
    }
    setOpen(true)
  }

  /** The page's own Back button: like the browser's, or straight to the builder after a reload. */
  function back() {
    if (openedHere.current) {
      window.history.back()
      return
    }
    try {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
    } catch {
      // The address keeps "#history"; the builder still shows.
    }
    setOpen(false)
  }

  /** Something else took over the address (a jump to the builder). */
  function leave() {
    openedHere.current = false
    setOpen(false)
  }

  return { open, show, back, leave }
}
