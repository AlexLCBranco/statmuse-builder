import { useSyncExternalStore } from 'react'

/** The phone layout: the same width as every `@media (max-width: 640px)` in the CSS. */
export const PHONE_QUERY = '(max-width: 640px)'

/**
 * Whether a CSS media query matches now; re-renders when that changes (a
 * phone turned sideways, a window resized). Used where the phone layout
 * changes what is in the page, not just how it looks (CSS does the rest).
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => window.matchMedia(query).matches,
  )
}
