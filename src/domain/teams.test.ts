import { describe, expect, it } from 'vitest'

import { bioRows, withStints, type Bio } from './bio'
import { STINTS, STINTS_SEASON } from './data/stints'
import sample from './fixtures/nba-player-movement.sample.json'
import { arrivalText, buildStints, parseMoves, playerKey, playerSlug, seasonOf, stintText, teamsText, type LogSeason, type Move } from './teams'

const KINGS = { code: 'SAC', name: 'Sacramento Kings' }
const SPURS = { code: 'SAS', name: 'San Antonio Spurs' }
const HEAT = { code: 'MIA', name: 'Miami Heat' }
const CAVS = { code: 'CLE', name: 'Cleveland Cavaliers' }
const log = (...seasons: [number, ...{ code: string; name: string }[]][]): LogSeason[] =>
  seasons.map(([year, ...teams]) => ({ year, teams }))
const move = (date: string, by: Move['by'], code: string): Move => ({ date, by, code, player: 'x' })

describe('parseMoves (SM-31): NBA.com player movement list, saved copy', () => {
  const moves = parseMoves(sample)

  it('keeps trades, first signings and waiver claims, oldest first', () => {
    expect(moves).toEqual([
      { date: '2023-07-07', by: 'signing', code: 'HOU', player: 'fred-vanvleet' },
      { date: '2025-02-03', by: 'trade', code: 'SAS', player: 'deaaron-fox' },
      { date: '2026-07-06', by: 'trade', code: 'MIA', player: 'bobby-portis-jr' },
      { date: '2026-10-19', by: 'waivers', code: 'PHX', player: 'drew-timme' },
    ])
  })

  it('leaves out re-signings, rookie-scale contracts, waivers, contract changes and picks', () => {
    expect(moves.filter((m) => m.player === 'deaaron-fox')).toHaveLength(1)
    expect(moves.some((m) => m.player === 'reece-beekman' || m.player === 'duop-reath' || m.player === '')).toBe(false)
  })

  it('refuses a file that is not the list', () => {
    expect(() => parseMoves({ hello: 1 })).toThrow()
  })
})

describe('names (SM-31)', () => {
  it('spells a player as NBA.com does, and matches with or without "Jr."', () => {
    expect(playerSlug("De'Aaron Fox")).toBe('deaaron-fox')
    expect(playerSlug('Luka Dončić')).toBe('luka-doncic')
    expect(playerKey('Bobby Portis')).toBe(playerKey('bobby-portis-jr'))
    expect(playerKey('Trey Murphy III')).toBe('trey-murphy')
  })

  it('puts a date in its season', () => {
    expect(seasonOf('2025-02-03')).toBe(2025)
    expect(seasonOf('2024-07-01')).toBe(2025)
    expect(seasonOf('2024-06-30')).toBe(2024)
  })
})

describe('buildStints (SM-31)', () => {
  it('a one-team player: drafted by that team', () => {
    const stints = buildStints(log([2019, SPURS], [2018, SPURS], [2020, SPURS]), [], { round: 1, pick: 3, team: 'SAS' })
    expect(stints).toEqual([{ team: 'San Antonio Spurs', code: 'SAS', from: 2018, to: 2020, how: { by: 'draft', round: 1, pick: 3 } }])
    expect(stintText(stints[0]!, 2020, 'SAS')).toBe('San Antonio Spurs, 2017-18 to now: drafted (round 1, pick 3).')
  })

  it('a traded player: the season he moved has both teams, in the order he played for them', () => {
    // ESPN lists the season's teams by its own number, not by date: Spurs before Kings here.
    const stints = buildStints(log([2024, KINGS], [2025, SPURS, KINGS], [2026, SPURS]), [move('2025-02-03', 'trade', 'SAS')], { round: 1, pick: 5, team: 'SAC' })
    expect(stints.map((s) => stintText(s, 2026, 'SAS'))).toEqual([
      'Sacramento Kings, 2023-24 to 2024-25: drafted (round 1, pick 5).',
      'San Antonio Spurs, 2024-25 to now: traded there in February 2025.',
    ])
  })

  it('SM-52: on one line, the years he started and ended with each team', () => {
    const kings = { team: 'Sacramento Kings', code: 'SAC', from: 2018, to: 2025 }
    const spurs = { team: 'San Antonio Spurs', code: 'SAS', from: 2025, to: 2025, how: { by: 'trade' as const, date: '2025-02-03' } }
    expect(teamsText([{ ...kings, how: { by: 'draft', round: 1, pick: 5 } }], 2025, 'SAC')).toBe('SAC 2017-')
    // Half a season is one year; a player who left the league has no open end.
    expect(teamsText([kings, spurs], 2027)).toBe('SAC 2017-25 → SAS 2025 (traded Feb 2025)')
    expect(teamsText([kings, { ...spurs, to: 2027, how: { by: 'waivers', date: '2024-10-20' } }], 2027, 'SAS')).toBe('SAC 2017-25 → SAS 2024- (picked up Oct 2024)')
  })

  it('a signed free agent, and an undrafted player who signed', () => {
    const vet = buildStints(log([2023, KINGS], [2024, HEAT]), [move('2023-07-07', 'signing', 'MIA')], { round: 2, pick: 40, team: 'SAC' })
    expect(stintText(vet[1]!, 2027)).toBe('Miami Heat, 2023-24: signed in July 2023.')
    const undrafted = buildStints(log([2017, HEAT]), [move('2016-07-16', 'signing', 'MIA')])
    expect(undrafted[0]!.how).toEqual({ by: 'signing', date: '2016-07-16' })
  })

  it('two spells with one team are two rows, each with its own "how"', () => {
    const stints = buildStints(
      log([2009, CAVS], [2010, CAVS], [2011, HEAT], [2015, CAVS], [2016, CAVS]),
      [move('2014-07-11', 'signing', 'CLE')],
      { round: 1, pick: 1, team: 'CLE' },
    )
    expect(stints.map((s) => [s.code, s.from, s.to, s.how?.by])).toEqual([
      ['CLE', 2009, 2010, 'draft'],
      ['MIA', 2011, 2011, undefined],
      ['CLE', 2015, 2016, 'signing'],
    ])
  })

  it('a stint the sources cannot explain: team and years, a dash for the how', () => {
    // Drafted by another team (traded on draft night): no move, nothing guessed.
    const stints = buildStints(log([2019, KINGS]), [], { round: 1, pick: 3, team: 'ATL' })
    expect(stints[0]!.how).toBeUndefined()
    expect(stintText(stints[0]!, 2027)).toBe('Sacramento Kings, 2018-19.')
  })

  it('a move from a season before the team before him does not count', () => {
    const stints = buildStints(log([2016, HEAT], [2017, HEAT], [2018, KINGS], [2022, SPURS]), [move('2015-07-01', 'signing', 'SAS')])
    expect(stints.at(-1)!.how).toBeUndefined()
  })

  it('a waiver claim, and a stint that started this season', () => {
    const stints = buildStints(log([2027, SPURS]), [move('2026-10-20', 'waivers', 'SAS')])
    expect(stintText(stints[0]!, 2027, 'SAS')).toBe('San Antonio Spurs, 2026-27, now: claimed off waivers in October 2026.')
    expect(arrivalText(undefined)).toBe('—')
  })

  it('no games: no stints', () => {
    expect(buildStints([], [move('2026-07-01', 'signing', 'SAS')])).toEqual([])
  })
})

describe('the TEAMS line on the card (SM-31)', () => {
  const fox: Bio = {
    team: 'SAS',
    draft: { year: 2017, round: 1, pick: 5, team: 'SAC', teamName: 'Sacramento Kings' },
    colleges: [{ id: '96', name: 'Kentucky', seasons: [{ year: 2017 }] }],
    stints: [
      { team: 'Sacramento Kings', code: 'SAC', from: 2018, to: 2025, how: { by: 'draft', round: 1, pick: 5 } },
      { team: 'San Antonio Spurs', code: 'SAS', from: 2025, to: 2027, how: { by: 'trade', date: '2025-02-03' } },
    ],
  }

  const row = (bio: Bio) => bioRows(bio, { name: 'X', season: 2027, today: '2026-12-18', stats: null }).find((r) => r.key === 'teams')!

  it('one row for all his teams; its hover has each one in full', () => {
    expect(row(fox).parts[0]).toBe('SAC 2017-25 → SAS 2025- (traded Feb 2025)')
    expect(row(fox).title).toBe('Sacramento Kings, 2017-18 to 2024-25: drafted (round 1, pick 5).\nSan Antonio Spurs, 2024-25 to now: traded there in February 2025.')
  })

  it('no stints: it says so', () => {
    expect(row({ ...fox, stints: undefined }).parts[0]).toBe('No NBA games yet')
    expect(withStints({ A: { team: 'SAS' } }, { A: [] }).A).toEqual({ team: 'SAS' })
  })

  it('the synced data: every stint in order, inside the seasons, and "how" only of the known kinds', () => {
    expect(Object.keys(STINTS).length).toBeGreaterThan(400)
    for (const [name, stints] of Object.entries(STINTS)) {
      stints.forEach((s, i) => {
        expect(s.from, name).toBeLessThanOrEqual(s.to)
        expect(s.to, name).toBeLessThanOrEqual(STINTS_SEASON)
        if (i > 0) expect(s.from, name).toBeGreaterThanOrEqual(stints[i - 1]!.to)
        if (s.how) expect(['draft', 'trade', 'signing', 'waivers'], name).toContain(s.how.by)
      })
    }
    expect(STINTS["De'Aaron Fox"]!.map((s) => s.code)).toEqual(['SAC', 'SAS'])
  })
})
