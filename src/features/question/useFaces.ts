import { useEffect, useState } from 'react'

import type { Face } from '../../domain/face'

type Faces = Readonly<Record<string, Face>>

/** The data once loaded, kept for the whole visit. */
let loaded: Faces | null = null

/**
 * Every roster player's photo id and shirt number (SM-21), or null until a
 * player is first picked (`wanted`). A separate file, like the background
 * line's, so the first paint never waits for it.
 */
export function useFaces(wanted: boolean): Faces | null {
  const [faces, setFaces] = useState<Faces | null>(loaded)

  useEffect(() => {
    if (!wanted || faces) return
    let live = true
    import('../../domain/data/faces').then(
      (module) => {
        loaded = module.FACES
        if (live) setFaces(module.FACES)
      },
      // Offline or blocked: no photo, the rest of the page works.
      () => undefined,
    )
    return () => {
      live = false
    }
  }, [wanted, faces])

  return faces
}
