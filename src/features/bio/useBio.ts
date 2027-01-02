import { useEffect, useState } from 'react'

import { withBbref, withNbaIds, withPlaces, withSalaries, withStints, type Bio } from '../../domain/bio'

type Bios = Readonly<Record<string, Bio>>

/** The data once loaded, kept for the whole visit: every player after the first is instant. */
let loaded: Bios | null = null
/** The season the pay is for (2027 is 2026-27), once loaded. */
let season = 0
/** The day the data was last synced ("2026-12-30"), once loaded. */
let synced = ''

/**
 * The background of one roster player, or null while it loads (or when there
 * is no `name`). The data is a separate file the browser fetches the first
 * time a player is picked, so the page's first paint and typing in the boxes
 * never wait for it.
 */
export function useBio(name: string | null): Bio | null {
  const [bios, setBios] = useState<Bios | null>(loaded)

  useEffect(() => {
    if (!name || bios) return
    let live = true
    // SM-24, SM-31, SM-33, SM-32: the pay, the teams, the hometowns' spots, the Basketball-Reference ids and (SM-53) the NBA.com ids come in their own files, loaded at the same time.
    Promise.all([
      import('../../domain/data/bios'),
      import('../../domain/data/salaries'),
      import('../../domain/data/stints'),
      import('../../domain/data/places'),
      import('../../domain/data/bbref'),
      import('../../domain/data/nbaIds'),
    ]).then(
      ([bioData, salaryData, stintData, placeData, bbrefData, nbaData]) => {
        loaded = withNbaIds(withBbref(withPlaces(withStints(withSalaries(bioData.BIOS, salaryData.SALARIES), stintData.STINTS), placeData.PLACES), bbrefData.BBREF_IDS), nbaData.NBA_IDS)
        season = salaryData.SALARIES_SEASON
        synced = bioData.BIOS_SYNCED
        if (live) setBios(loaded)
      },
      // Offline or blocked: no line, the rest of the page works.
      () => undefined,
    )
    return () => {
      live = false
    }
  }, [name, bios])

  return name && bios ? (bios[name] ?? null) : null
}

/** The season the pay in the data is for (2027 is 2026-27); read it after useBio gave a record. */
export function salarySeason(): number {
  return season
}

/** The day the data was last synced (SM-47); read it after useBio gave a record. */
export function bioSynced(): string {
  return synced
}
