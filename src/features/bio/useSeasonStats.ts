import { useEffect, useState } from 'react'

import { readSeasonStats, seasonStatsUrl, type SeasonStats } from '../../domain/season'

/** What ESPN said: his numbers, or 'none' when he has no games this season. */
type Answer = SeasonStats | 'none'

/** Answers kept for the whole visit, so picking a player again asks nothing. */
const known = new Map<string, Answer>()

/** Longer than this and the line does without. */
const WAIT_MS = 10_000

/**
 * A player's numbers this season (SM-41), read from ESPN when he is picked.
 * Null while they load, and when ESPN does not answer: the rest of the page
 * works without them.
 */
export function useSeasonStats(espnId: string | undefined, season: number): Answer | null {
  const url = espnId && season ? seasonStatsUrl(espnId, season) : null
  const [got, setGot] = useState<{ url: string; answer: Answer } | null>(null)

  useEffect(() => {
    if (!url || known.has(url)) return
    let live = true
    fetch(url, { signal: AbortSignal.timeout(WAIT_MS) })
      .then(async (response): Promise<Answer | null> => {
        // ESPN answers 404, "No stats found", for a player with no games this season.
        if (response.status === 404) return 'none'
        return response.ok ? readSeasonStats(await response.json()) : null
      })
      .then(
        (answer) => {
          if (!answer) return
          known.set(url, answer)
          if (live) setGot({ url, answer })
        },
        // Offline, blocked or too slow: no second line.
        () => undefined,
      )
    return () => {
      live = false
    }
  }, [url])

  if (!url) return null
  return known.get(url) ?? (got?.url === url ? got.answer : null)
}
