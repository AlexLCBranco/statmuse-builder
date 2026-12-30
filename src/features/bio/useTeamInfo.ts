import { useEffect, useState } from 'react'

import type { TeamInfo, TeamPeople } from '../../domain/teamInfo'

interface TeamData {
  info: Readonly<Record<string, TeamInfo>>
  synced: string
  people: Readonly<Record<string, TeamPeople>>
  checked: string
}

/** The data once loaded, kept for the whole visit. */
let loaded: TeamData | null = null

/** Every team's record and people (SM-45), fetched the first time a team is picked; null while they load. */
export function useTeamInfo(): TeamData | null {
  const [data, setData] = useState<TeamData | null>(loaded)

  useEffect(() => {
    if (data) return
    let live = true
    Promise.all([import('../../domain/data/teamInfo'), import('../../domain/data/teamPeople')]).then(
      ([info, people]) => {
        loaded = { info: info.TEAM_INFO, synced: info.TEAM_INFO_SYNCED, people: people.TEAM_PEOPLE, checked: people.TEAM_PEOPLE_CHECKED }
        if (live) setData(loaded)
      },
      // Offline or blocked: no line, the rest of the page works.
      () => undefined,
    )
    return () => {
      live = false
    }
  }, [data])

  return data
}
