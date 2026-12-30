import { describe, expect, it } from 'vitest'

import { movedPlayers, SYNC_LIMITS, syncProblems, withoutDates, type SyncSnapshot } from './syncCheck'

/** 500 players, 30 teams; `born` and `team` for all, `pay` for one in three. */
function league(change: (name: string, i: number) => Record<string, unknown> | null = () => ({})): SyncSnapshot {
  const players: Record<string, Record<string, unknown>> = {}
  for (let i = 0; i < 500; i++) {
    const changed = change(`P${i}`, i)
    if (changed) players[`P${i}`] = { team: `T${i % 30}`, born: '2000-01-01', ...(i % 3 === 0 && { pay: 5 }), ...changed }
  }
  return { players, teams: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`T${i}`, { wins: 1, coach: 'A Coach' }])) }
}
const before = league()

describe('syncProblems (SM-47)', () => {
  it('a normal day is fine: a trade, a few waived, a new player, a lost birth date', () => {
    const after = league((_, i) => (i < 5 ? null : i < 12 ? { team: 'T29' } : i === 20 ? { born: undefined } : {}))
    const more = { ...after, players: { ...after.players, Rookie: { team: 'T1' } } }
    expect(syncProblems(before, more)).toEqual([])
    expect(syncProblems(before, before)).toEqual([])
  })

  it('a half-empty answer stops: half of the players are gone', () => {
    expect(syncProblems(before, league((_, i) => (i % 2 ? null : {})))).toEqual([expect.stringMatching(/^250 players are gone \(the limit is 10\): P1, P3/)])
  })

  it('exactly the limit is fine, one more is not', () => {
    const { gone, moved } = SYNC_LIMITS
    expect(syncProblems(before, league((_, i) => (i < gone ? null : {})))).toEqual([])
    expect(syncProblems(before, league((_, i) => (i <= gone ? null : {})))).toHaveLength(1)
    expect(syncProblems(before, league((_, i) => (i < moved ? { team: 'NEW' } : {})))).toEqual([])
    expect(syncProblems(before, league((_, i) => (i <= moved ? { team: 'NEW' } : {})))).toEqual([expect.stringMatching(/^41 players changed team \(the limit is 40\)/)])
  })

  it('a field most players have went empty: stops; one that few have does not count', () => {
    expect(syncProblems(before, league((_, i) => (i < 100 ? { born: undefined } : {})))).toEqual(['"born" is now empty for 100 of the 500 players who had it'])
    expect(syncProblems(before, league(() => ({ pay: undefined })))).toEqual([])
  })

  it('a missing team, or coaches gone from the teams, stops', () => {
    const { T3: _gone, ...rest } = before.teams
    expect(syncProblems(before, { ...before, teams: rest })).toEqual(['Teams are missing: T3'])
    const noCoach = Object.fromEntries(Object.keys(before.teams).map((team) => [team, { wins: 1 }]))
    expect(syncProblems(before, { ...before, teams: noCoach })).toEqual(['"coach" is now empty for 30 of the 30 teams who had it'])
  })

  it('names who changed team', () => {
    expect(movedPlayers({ A: { team: 'DAL' }, B: { team: 'NYK' }, C: {} }, { A: { team: 'LAL' }, B: { team: 'NYK' }, C: { team: 'BOS' } })).toEqual(['A: DAL -> LAL'])
  })
})

describe('withoutDates', () => {
  it('ignores the sync dates and the line endings, never a birth date', () => {
    const file = (day: string, born: string) => ` * synced ${day}. Generated\nexport const BIOS_SYNCED = '${day}'\n"updated": "${day}"\n{"born":"${born}"}`
    expect(withoutDates(file('2026-12-29', '2000-01-01'))).toBe(withoutDates(file('2026-12-30', '2000-01-01').replace(/\n/g, '\r\n')))
    expect(withoutDates(file('2026-12-29', '2000-01-01'))).not.toBe(withoutDates(file('2026-12-29', '2000-01-02')))
  })
})
