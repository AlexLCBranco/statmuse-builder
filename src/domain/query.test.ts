import { describe, expect, it } from 'vitest'

import { FACTORY_SELECTIONS } from './defaults'
import {
  activeFilterCount,
  addName,
  joinNames,
  MAX_NAMES,
  removeName,
  activeFilters,
  buildQuestion,
  clearAll,
  DEFAULT_QUERY,
  effectivePeriod,
  isReady,
  isRowDefault,
  parseLastN,
  applySwap,
  canSwapPlayers,
  canSwapWith,
  swapChoices,
  swapWith,
  playerBoxTeam,
  questionParts,
  swapPlayers,
  resetRow,
  setMode,
  tooManyFilters,
  type QueryState,
} from './query'
import { statmuseUrl } from './slug'

/** A player-mode query. */
const q = (overrides: Partial<QueryState>): QueryState => ({ ...DEFAULT_QUERY, player: 'Jayson Tatum', ...overrides })
/** A leaders-mode query. */
const leaders = (overrides: Partial<QueryState>): QueryState => ({
  ...DEFAULT_QUERY,
  mode: 'leaders',
  team: 'Celtics',
  stat: 'points',
  ...overrides,
})
/** A game-by-game query. */
const log = (overrides: Partial<QueryState>): QueryState => q({ player: 'LeBron James', view: 'gamelog', ...overrides })

describe('DEFAULT_QUERY', () => {
  it('starts empty: no player, all stats, every filter on Any', () => {
    expect(DEFAULT_QUERY).toEqual({
      mode: 'player',
      view: 'averages',
      player: '',
      team: '',
      stat: 'stats',
      quarter: '',
      court: '',
      opponent: [],
      vsPlayer: '',
      withPlayer: [],
      without: [],
      rest: '',
      period: '',
      lastN: '',
      result: '',
    })
    expect(buildQuestion(DEFAULT_QUERY)).toBe('stats')
    expect(isReady(DEFAULT_QUERY)).toBe(false)
  })
})

describe('buildQuestion (player mode)', () => {
  it('uses just player and stat when no filters are set', () => {
    expect(buildQuestion(q({}))).toBe('Jayson Tatum stats')
  })

  it.each([
    [{ stat: 'points' }, 'Jayson Tatum points'],
    [{ stat: 'steals' }, 'Jayson Tatum steals'],
    [{ stat: 'blocks' }, 'Jayson Tatum blocks'],
    [{ stat: 'turnovers' }, 'Jayson Tatum turnovers'],
    [{ stat: 'minutes' }, 'Jayson Tatum minutes'],
    [{ quarter: 'in the 4th quarter' }, 'Jayson Tatum stats in the 4th quarter'],
    [{ quarter: 'in the 1st half' }, 'Jayson Tatum stats in the 1st half'],
    [{ court: 'at home' }, 'Jayson Tatum stats at home'],
    [{ court: 'on the road' }, 'Jayson Tatum stats on the road'],
    [{ opponent: ['Lakers'] }, 'Jayson Tatum stats vs Lakers'],
    [{ opponent: ['Trail Blazers'] }, 'Jayson Tatum stats vs Trail Blazers'],
    [{ vsPlayer: 'Kon Knueppel' }, 'Jayson Tatum stats vs Kon Knueppel'],
    [{ without: ['Jaylen Brown'] }, 'Jayson Tatum stats without Jaylen Brown'],
    [{ result: 'in wins' }, 'Jayson Tatum stats in wins'],
    [{ result: 'in losses' }, 'Jayson Tatum stats in losses'],
    [{ period: 'career' }, 'Jayson Tatum stats career'],
    [{ period: 'in the playoffs' }, 'Jayson Tatum stats in the playoffs'],
  ])('adds a single filter %o', (overrides, expected) => {
    expect(buildQuestion(q(overrides))).toBe(expected)
  })

  it('orders every filter: stat, quarter, court, opponent, result, period', () => {
    const all = q({
      stat: 'assists',
      quarter: 'in the 4th quarter',
      court: 'on the road',
      opponent: ['Lakers'],
      result: 'in wins',
      period: 'this season',
    })
    expect(buildQuestion(all)).toBe('Jayson Tatum assists in the 4th quarter on the road vs Lakers in wins this season')
  })

  it('puts the opponent player right after the opponent team', () => {
    expect(buildQuestion(q({ stat: 'points', opponent: ['Hornets'], vsPlayer: 'Kon Knueppel', result: 'in wins' }))).toBe(
      'Jayson Tatum points vs Hornets vs Kon Knueppel in wins',
    )
  })

  it('puts "without" after the vs parts and before the result', () => {
    expect(
      buildQuestion(q({ stat: 'points', opponent: ['Lakers'], vsPlayer: 'LeBron James', without: ['Jaylen Brown'], result: 'in wins' })),
    ).toBe('Jayson Tatum points vs Lakers vs LeBron James without Jaylen Brown in wins')
  })

  // SM-20. Checked on StatMuse 2026-12-12: "Jamal Murray stats with Nikola
  // Jokic" (+ "vs Lakers", + "last 5 games", + "without Aaron Gordon") and
  // "Nuggets stats with Nikola Jokic" all answered right.
  it('"with" a teammate: after the vs parts, before "without"', () => {
    const murray = (changes: Partial<QueryState>) => q({ player: 'Jamal Murray', ...changes })
    expect(buildQuestion(murray({ withPlayer: ['Nikola Jokic'], period: 'this season' }))).toBe(
      'Jamal Murray stats with Nikola Jokic this season',
    )
    expect(buildQuestion(murray({ opponent: ['Lakers'], withPlayer: ['Nikola Jokic'] }))).toBe(
      'Jamal Murray stats vs Lakers with Nikola Jokic',
    )
    expect(buildQuestion(murray({ withPlayer: ['Nikola Jokic'], lastN: '5' }))).toBe(
      'Jamal Murray stats with Nikola Jokic last 5 games',
    )
    expect(activeFilters(murray({ withPlayer: ['Nikola Jokic'] }))).toEqual(['withPlayer'])
  })

  it('"with" and "without" together: the question says both', () => {
    expect(buildQuestion(q({ player: 'Jamal Murray', withPlayer: ['Nikola Jokic'], without: ['Aaron Gordon'] }))).toBe(
      'Jamal Murray stats with Nikola Jokic without Aaron Gordon',
    )
  })

  it('"with" works for a team in the Player box', () => {
    expect(buildQuestion(q({ player: 'Nuggets', withPlayer: ['Nikola Jokic'] }))).toBe('Nuggets stats with Nikola Jokic')
  })

  it('"with" trims spaces and leaves an empty box out', () => {
    expect(buildQuestion(q({ withPlayer: ['  Jaylen Brown '] }))).toBe('Jayson Tatum stats with Jaylen Brown')
    expect(buildQuestion(q({ withPlayer: ['   '] }))).toBe('Jayson Tatum stats')
  })

  it('trims spaces around typed names', () => {
    expect(buildQuestion(q({ player: '  Any Name Typed  ' }))).toBe('Any Name Typed stats')
    expect(buildQuestion(q({ vsPlayer: '  Kon Knueppel ' }))).toBe('Jayson Tatum stats vs Kon Knueppel')
    expect(buildQuestion(q({ vsPlayer: '   ' }))).toBe('Jayson Tatum stats')
    expect(buildQuestion(q({ without: [' Jaylen Brown  '] }))).toBe('Jayson Tatum stats without Jaylen Brown')
    expect(buildQuestion(q({ without: ['  '] }))).toBe('Jayson Tatum stats')
  })

  it('accepts names that are not in the suggestion list', () => {
    expect(buildQuestion(q({ player: 'Michael Jordan', period: 'career' }))).toBe('Michael Jordan stats career')
  })

  it('leaves the player out when it is empty', () => {
    expect(buildQuestion(q({ player: '', period: 'career' }))).toBe('stats career')
  })
})

describe('buildQuestion (leaders mode)', () => {
  it('asks for "<team> <stat> leaders"', () => {
    expect(buildQuestion(leaders({}))).toBe('Celtics points leaders')
    expect(buildQuestion(leaders({ team: 'Lakers', stat: 'assists', period: 'this season' }))).toBe(
      'Lakers assists leaders this season',
    )
  })

  it.each([
    [{ stat: 'steals' }, 'Celtics steals leaders'],
    [{ stat: 'three pointers made' }, 'Celtics three pointers made leaders'],
    [{ quarter: 'in the 4th quarter' }, 'Celtics points leaders in the 4th quarter'],
    [{ court: 'at home' }, 'Celtics points leaders at home'],
    [{ opponent: ['Warriors'] }, 'Celtics points leaders vs Warriors'],
    [{ result: 'in wins' }, 'Celtics points leaders in wins'],
    [{ period: 'last season' }, 'Celtics points leaders last season'],
    [{ period: 'in the playoffs' }, 'Celtics points leaders in the playoffs'],
    [{ lastN: '7' }, 'Celtics points leaders last 7 games'],
  ])('adds a single filter %o', (overrides, expected) => {
    expect(buildQuestion(leaders(overrides))).toBe(expected)
  })

  it('orders the filters: quarter, court, opponent, result, period', () => {
    expect(
      buildQuestion(leaders({ quarter: 'in the 4th quarter', result: 'in wins', period: 'last 10 games' })),
    ).toBe('Celtics points leaders in the 4th quarter in wins last 10 games')
    expect(
      buildQuestion(leaders({ team: 'Lakers', stat: 'rebounds', court: 'at home', opponent: ['Warriors'], period: 'last season' })),
    ).toBe('Lakers rebounds leaders at home vs Warriors last season')
  })

  it('leaves Vs player out, but keeps it in the state', () => {
    const query = leaders({ vsPlayer: 'LeBron James', without: ['Jaylen Brown'], result: 'in wins' })
    expect(buildQuestion(query)).toBe('Celtics points leaders without Jaylen Brown in wins')
    expect(buildQuestion(setMode(query, 'player'))).toBe('points vs LeBron James without Jaylen Brown in wins')
  })

  // Checked on StatMuse 2026-12-20: each was applied (see PROJECT.md).
  it('SM-36: "without" with one and with three names, where player mode puts it', () => {
    expect(buildQuestion(leaders({ team: 'Grizzlies', without: ['Ty Jerome'], period: 'last 5 games' }))).toBe(
      'Grizzlies points leaders without Ty Jerome last 5 games',
    )
    expect(buildQuestion(leaders({ team: 'Lakers', without: ['Luka Doncic', 'LeBron James', 'Austin Reaves'], period: 'last season' }))).toBe(
      'Lakers points leaders without Luka Doncic, LeBron James and Austin Reaves last season',
    )
    expect(buildQuestion(leaders({ team: 'Grizzlies', quarter: 'in the 4th quarter', without: ['Ty Jerome'], lastN: '5' }))).toBe(
      'Grizzlies points leaders in the 4th quarter without Ty Jerome last 5 games',
    )
  })

  it('SM-36: "with", alone and together with "without"', () => {
    expect(buildQuestion(leaders({ team: 'Grizzlies', withPlayer: ['Ja Morant'], period: 'last 10 games' }))).toBe(
      'Grizzlies points leaders with Ja Morant last 10 games',
    )
    expect(buildQuestion(leaders({ team: 'Lakers', withPlayer: ['LeBron James'], without: ['Luka Doncic'], period: 'last season' }))).toBe(
      'Lakers points leaders with LeBron James without Luka Doncic last season',
    )
  })

  it('SM-36: the league has neither; they come back with a team', () => {
    const nba = leaders({ team: 'NBA', withPlayer: ['Ja Morant'], without: ['Ty Jerome'] })
    expect(buildQuestion(nba)).toBe('NBA points leaders')
    expect(buildQuestion({ ...nba, team: 'Grizzlies' })).toBe('Grizzlies points leaders with Ja Morant without Ty Jerome')
  })

  it('never asks for "stats leaders" or "turnovers leaders"', () => {
    expect(buildQuestion(leaders({ stat: 'stats' }))).toBe('Celtics points leaders')
    expect(buildQuestion(leaders({ stat: 'turnovers' }))).toBe('Celtics points leaders')
  })

  it('league-wide: "NBA <stat> leaders", without "last N games"', () => {
    const nba = leaders({ team: 'NBA', stat: 'assists' })
    expect(buildQuestion({ ...nba, period: 'this season' })).toBe('NBA assists leaders this season')
    expect(buildQuestion({ ...nba, period: 'last 10 games' })).toBe('NBA assists leaders')
    expect(buildQuestion({ ...nba, lastN: '7', period: 'career' })).toBe('NBA assists leaders career')
  })

  it('is ready with a team, not with a player', () => {
    expect(isReady(leaders({ team: '', player: 'LeBron James' }))).toBe(false)
    expect(isReady(leaders({ team: 'Celtics' }))).toBe(true)
  })
})

describe('buildQuestion (game by game)', () => {
  it('"All stats" is just "game log"', () => {
    expect(buildQuestion(log({ result: 'in wins', period: 'last 5 games' }))).toBe(
      'LeBron James game log in wins last 5 games',
    )
  })

  it('a chosen stat goes before "game log"', () => {
    expect(buildQuestion(log({ stat: 'points', period: 'last 5 games' }))).toBe(
      'LeBron James points game log last 5 games',
    )
    expect(buildQuestion(log({ stat: 'three pointers made' }))).toBe('LeBron James three pointers made game log')
  })

  it.each([
    [{ quarter: 'in the 4th quarter', period: 'last 5 games' }, 'LeBron James game log in the 4th quarter last 5 games'],
    [{ opponent: ['Warriors'], period: 'last season' }, 'LeBron James game log vs Warriors last season'],
    [{ lastN: '3' }, 'LeBron James game log last 3 games'],
    [{ court: 'at home', period: 'last 5 games' }, 'LeBron James game log at home last 5 games'],
    [{ vsPlayer: 'Stephen Curry' }, 'LeBron James game log vs Stephen Curry'],
    [{ without: ['Joel Embiid'] }, 'LeBron James game log without Joel Embiid'],
    [{ period: 'this season' }, 'LeBron James game log this season'],
    [{ period: 'in the playoffs' }, 'LeBron James game log in the playoffs'],
    [{ period: 'career' }, 'LeBron James game log career'],
  ])('takes every filter the averages view takes %o', (overrides, expected) => {
    expect(buildQuestion(log(overrides))).toBe(expected)
  })

  it('stacks the filters in the same order as averages', () => {
    const all = {
      stat: 'three pointers made',
      court: 'at home',
      opponent: ['Warriors'],
      vsPlayer: 'Stephen Curry',
      result: 'in wins',
      period: 'career',
    }
    expect(buildQuestion(log(all))).toBe(
      'LeBron James three pointers made game log at home vs Warriors vs Stephen Curry in wins career',
    )
  })

  it('only applies in player mode', () => {
    expect(buildQuestion(leaders({ view: 'gamelog' }))).toBe('Celtics points leaders')
  })
})

describe('back-to-back preset', () => {
  const B2B = 'on the second night of a back to back'

  it('adds the verified phrasing after the vs/without parts, before result and period', () => {
    expect(buildQuestion(q({ rest: B2B }))).toBe('Jayson Tatum stats on the second night of a back to back')
    expect(
      buildQuestion(q({ stat: 'points', quarter: 'in the 4th quarter', court: 'on the road', opponent: ['Knicks'], rest: B2B, period: 'career' })),
    ).toBe('Jayson Tatum points in the 4th quarter on the road vs Knicks on the second night of a back to back career')
    expect(buildQuestion(q({ without: ['Jaylen Brown'], rest: B2B, result: 'in wins' }))).toBe(
      'Jayson Tatum stats without Jaylen Brown on the second night of a back to back in wins',
    )
  })

  it('works for team leaders, league leaders and the game log', () => {
    expect(buildQuestion(leaders({ team: 'Lakers', rest: B2B, period: 'last season' }))).toBe(
      'Lakers points leaders on the second night of a back to back last season',
    )
    expect(buildQuestion(leaders({ team: 'NBA', rest: B2B }))).toBe('NBA points leaders on the second night of a back to back')
    expect(buildQuestion(log({ rest: B2B, result: 'in wins', period: 'last season' }))).toBe(
      'LeBron James game log on the second night of a back to back in wins last season',
    )
  })

  it('goes into the URL slug', () => {
    expect(statmuseUrl(buildQuestion(q({ rest: B2B })))).toBe(
      'https://www.statmuse.com/nba/ask/jayson-tatum-stats-on-the-second-night-of-a-back-to-back',
    )
  })

  it('is a resettable row, and Clear all puts it back to Any', () => {
    const query = q({ rest: B2B })
    expect(isRowDefault(query, 'rest')).toBe(false)
    expect(resetRow(query, 'rest').rest).toBe('')
    expect(clearAll(query).rest).toBe('')
    expect(activeFilterCount(query)).toBe(1)
  })
})

describe('setMode', () => {
  it('turns "All stats" into points when switching to leaders', () => {
    expect(setMode(q({ stat: 'stats' }), 'leaders').stat).toBe('points')
    expect(setMode(q({ stat: 'turnovers' }), 'leaders').stat).toBe('points')
  })

  it('keeps a stat both modes offer', () => {
    expect(setMode(q({ stat: 'rebounds' }), 'leaders').stat).toBe('rebounds')
    expect(setMode(leaders({ stat: 'blocks' }), 'player').stat).toBe('blocks')
  })

  it('keeps every other filter, and each mode keeps its own player/team', () => {
    const query = q({ quarter: 'in the 4th quarter', court: 'at home', opponent: ['Heat'], result: 'in wins', lastN: '7', team: 'Lakers' })
    const switched = setMode(query, 'leaders')
    expect(switched).toEqual({ ...query, mode: 'leaders', stat: 'points' })
    expect(buildQuestion(switched)).toBe('Lakers points leaders in the 4th quarter at home vs Heat in wins last 7 games')
    expect(setMode(switched, 'player').player).toBe('Jayson Tatum')
  })
})

describe('last N games', () => {
  it('overrides the period chip', () => {
    const query = q({ period: 'career', lastN: '7' })
    expect(effectivePeriod(query)).toBe('last 7 games')
    expect(buildQuestion(query)).toBe('Jayson Tatum stats last 7 games')
  })

  it('stays in the period slot after the other filters', () => {
    expect(buildQuestion(q({ lastN: '15', opponent: ['Heat'], result: 'in wins' }))).toBe(
      'Jayson Tatum stats vs Heat in wins last 15 games',
    )
  })

  it('falls back to the period chip when empty', () => {
    expect(effectivePeriod(q({ period: 'last season', lastN: '' }))).toBe('last season')
  })
})

describe('row reset', () => {
  const full = q({
    stat: 'points',
    quarter: 'in the 4th quarter',
    court: 'at home',
    opponent: ['Heat'],
    vsPlayer: 'Bam Adebayo',
    withPlayer: ['Tyler Herro'],
    without: ['Jaylen Brown'],
    result: 'in wins',
    period: 'career',
    lastN: '7',
  })

  it('knows when a row is at its default', () => {
    for (const key of ['stat', 'quarter', 'court', 'opponent', 'vsPlayer', 'withPlayer', 'without', 'result', 'period'] as const) {
      expect(isRowDefault(q({}), key)).toBe(true)
      expect(isRowDefault(full, key)).toBe(false)
    }
    expect(isRowDefault(q({ lastN: '7' }), 'period')).toBe(false)
  })

  it('the default stat is "All stats" for a player and points for leaders', () => {
    expect(isRowDefault(leaders({ stat: 'points' }), 'stat')).toBe(true)
    expect(isRowDefault(leaders({ stat: 'assists' }), 'stat')).toBe(false)
    expect(isRowDefault(q({ stat: 'points' }), 'stat')).toBe(false)
  })

  it.each(['quarter', 'court', 'opponent', 'vsPlayer', 'withPlayer', 'without', 'result'] as const)('resets only the %s row', (key) => {
    expect(resetRow(full, key)).toEqual({ ...full, [key]: Array.isArray(full[key]) ? [] : '' })
  })

  it('resets the stat to the default of the mode', () => {
    expect(resetRow(full, 'stat')).toEqual({ ...full, stat: 'stats' })
    expect(resetRow(leaders({ stat: 'assists' }), 'stat').stat).toBe('points')
  })

  it('resetting Period also clears "last N"', () => {
    expect(resetRow(full, 'period')).toEqual({ ...full, period: '', lastN: '' })
  })
})

describe('clearAll', () => {
  it('resets everything except mode and view', () => {
    const query = log({ quarter: 'in the 4th quarter', opponent: ['Heat'], lastN: '7', team: 'Lakers' })
    expect(clearAll(query)).toEqual({ ...DEFAULT_QUERY, view: 'gamelog' })
  })

  it('puts the button rows back to the saved defaults, and still empties the boxes', () => {
    const defaults = { ...FACTORY_SELECTIONS, stat: 'assists', quarter: 'in the 4th quarter', result: 'in wins', lastN: '7' }
    const query = q({ stat: 'points', court: 'at home', opponent: ['Heat'], vsPlayer: 'LeBron James', without: ['Al Horford'], period: 'career' })
    expect(clearAll(query, defaults)).toEqual({ ...DEFAULT_QUERY, ...defaults })
  })

  it('keeps the current mode and view, whatever the saved defaults say', () => {
    const defaults = { ...FACTORY_SELECTIONS, mode: 'leaders' as const, stat: 'rebounds' }
    expect(clearAll(log({ result: 'in wins' }), defaults)).toEqual({ ...DEFAULT_QUERY, view: 'gamelog', stat: 'rebounds' })
  })

  it('a saved stat this mode does not offer becomes the mode default', () => {
    const defaults = { ...FACTORY_SELECTIONS, stat: 'turnovers' }
    expect(clearAll(leaders({}), defaults).stat).toBe('points')
  })

  it('keeps leaders mode, with points as the stat', () => {
    expect(clearAll(leaders({ stat: 'assists', result: 'in wins' }))).toEqual({
      ...DEFAULT_QUERY,
      mode: 'leaders',
      stat: 'points',
    })
  })
})

describe('tooManyFilters', () => {
  const both = { vsPlayer: 'LeBron James', without: ['Stephen Curry'] }

  it('warns on the known failing case: team + vs player + without + wins', () => {
    const query = q({ ...both, opponent: ['Lakers'], result: 'in wins' })
    expect(activeFilterCount(query)).toBe(4)
    expect(tooManyFilters(query)).toBe(true)
  })

  it('does not warn with fewer than 4 filters', () => {
    expect(tooManyFilters(q({ ...both, opponent: ['Lakers'] }))).toBe(false)
    expect(tooManyFilters(q(both))).toBe(false)
  })

  it('does not warn unless Vs player and Without are both set', () => {
    const four = { quarter: 'in the 4th quarter', court: 'at home', opponent: ['Lakers'], result: 'in wins' }
    expect(tooManyFilters(q(four))).toBe(false)
    expect(tooManyFilters(q({ ...four, vsPlayer: 'LeBron James' }))).toBe(false)
    expect(tooManyFilters(q({ ...four, ...both }))).toBe(true)
  })

  it('counts "last N" as the period filter, and not the stat', () => {
    expect(tooManyFilters(q({ ...both, stat: 'points', result: 'in wins' }))).toBe(false)
    expect(tooManyFilters(q({ ...both, result: 'in wins', lastN: '5' }))).toBe(true)
  })

  it('ignores filters the mode hides', () => {
    expect(tooManyFilters(leaders({ ...both, opponent: ['Lakers'], result: 'in wins' }))).toBe(false)
  })
})

describe('parseLastN', () => {
  it.each([
    ['7', '7'],
    ['15', '15'],
    ['82', '82'],
    ['200', '82'],
    ['007', '7'],
    ['1a2', '12'],
    ['0', ''],
    ['', ''],
    ['abc', ''],
    ['-3', '3'],
  ])('%j -> %j', (raw, expected) => {
    expect(parseLastN(raw)).toBe(expected)
  })
})

describe('questionParts', () => {
  it('marks the subject part and keeps it first even when empty', () => {
    expect(questionParts(q({ player: '' }))).toEqual([
      { text: '', isSubject: true },
      { text: 'stats', isSubject: false },
    ])
    expect(questionParts(leaders({}))[0]).toEqual({ text: 'Celtics', isSubject: true })
  })
})

describe('isReady', () => {
  it('treats whitespace as no player', () => {
    expect(isReady(q({ player: '   ' }))).toBe(false)
    expect(isReady(q({ player: 'X' }))).toBe(true)
  })
})

describe('swapPlayers', () => {
  it('swaps the Player and Vs player boxes, so the question turns round', () => {
    const before = q({ player: 'Luka Doncic', vsPlayer: 'Devin Booker' })
    expect(buildQuestion(before)).toBe('Luka Doncic stats vs Devin Booker')
    const after = swapPlayers(before)
    expect(after.player).toBe('Devin Booker')
    expect(after.vsPlayer).toBe('Luka Doncic')
    expect(buildQuestion(after)).toBe('Devin Booker stats vs Luka Doncic')
  })

  it('keeps every other filter as it is', () => {
    const before = log({
      player: 'Luka Doncic',
      vsPlayer: 'Devin Booker',
      stat: 'assists',
      quarter: 'in the 4th quarter',
      court: 'at home',
      opponent: ['Suns'],
      without: ['Kyrie Irving'],
      result: 'in wins',
      period: 'career',
      lastN: '7',
      team: 'Lakers',
    })
    expect(swapPlayers(before)).toEqual({ ...before, player: 'Devin Booker', vsPlayer: 'Luka Doncic' })
  })

  it('trims both names, and swapping twice gives the same query back', () => {
    const before = q({ player: ' Luka Doncic ', vsPlayer: 'Devin Booker  ' })
    expect(swapPlayers(before)).toMatchObject({ player: 'Devin Booker', vsPlayer: 'Luka Doncic' })
    const clean = q({ player: 'Luka Doncic', vsPlayer: 'Devin Booker', result: 'in losses' })
    expect(swapPlayers(swapPlayers(clean))).toEqual(clean)
  })

  it('works with a team in the Player box too', () => {
    expect(buildQuestion(swapPlayers(q({ player: 'Timberwolves', vsPlayer: 'Stephen Curry' })))).toBe(
      'Stephen Curry stats vs Timberwolves',
    )
  })

  it('changes nothing when there is nothing to swap', () => {
    for (const query of [q({ vsPlayer: '' }), q({ player: '', vsPlayer: 'Devin Booker' }), leaders({ vsPlayer: 'Devin Booker' })]) {
      expect(swapPlayers(query)).toBe(query)
    }
  })
})

describe('canSwapPlayers: when the Swap players button shows', () => {
  it('shows only when both Player and Vs player are filled', () => {
    expect(canSwapPlayers(q({ player: 'Luka Doncic', vsPlayer: 'Devin Booker' }))).toBe(true)
    expect(canSwapPlayers(log({ vsPlayer: 'Stephen Curry' }))).toBe(true)
    expect(canSwapPlayers(q({ player: 'Luka Doncic', vsPlayer: '' }))).toBe(false)
    expect(canSwapPlayers(q({ player: '', vsPlayer: 'Devin Booker' }))).toBe(false)
    expect(canSwapPlayers(q({ player: '', vsPlayer: '' }))).toBe(false)
  })

  it('counts a box with only spaces as empty', () => {
    expect(canSwapPlayers(q({ player: '   ', vsPlayer: 'Devin Booker' }))).toBe(false)
    expect(canSwapPlayers(q({ player: 'Luka Doncic', vsPlayer: '  ' }))).toBe(false)
  })

  it('never shows in Team leaders mode, even with both values kept from player mode', () => {
    expect(canSwapPlayers(leaders({ player: 'Luka Doncic', vsPlayer: 'Devin Booker' }))).toBe(false)
  })
})

describe('a team in the Player box', () => {
  it('is the subject of a team-stats question with the usual filters', () => {
    // Checked on StatMuse 2026-11-15: this order and "this season without
    // Anthony Edwards" give the same answer (record, PPG, a game table).
    expect(buildQuestion(q({ player: 'Timberwolves', period: 'this season', without: ['Anthony Edwards'] }))).toBe(
      'Timberwolves stats without Anthony Edwards this season',
    )
    expect(isReady(q({ player: 'Timberwolves' }))).toBe(true)
  })

  it('keeps every filter, in both views', () => {
    const team = q({
      player: 'Celtics',
      stat: 'points',
      quarter: 'in the 4th quarter',
      court: 'at home',
      opponent: ['Lakers'],
      vsPlayer: 'LeBron James',
      without: ['Jayson Tatum'],
      result: 'in wins',
      lastN: '10',
    })
    expect(buildQuestion(team)).toBe(
      'Celtics points in the 4th quarter at home vs Lakers vs LeBron James without Jayson Tatum in wins last 10 games',
    )
    expect(activeFilterCount(team)).toBe(7)
    expect(buildQuestion({ ...team, view: 'gamelog', stat: 'stats' })).toBe(
      'Celtics game log in the 4th quarter at home vs Lakers vs LeBron James without Jayson Tatum in wins last 10 games',
    )
  })

  it('a typed team name works as typed, like a typed player name', () => {
    expect(buildQuestion(q({ player: 'trail blazers', result: 'in losses' }))).toBe('trail blazers stats in losses')
  })

  it('playerBoxTeam finds the team in any case, only in player mode', () => {
    expect(playerBoxTeam(q({ player: 'Timberwolves' }))).toBe('Timberwolves')
    expect(playerBoxTeam(q({ player: ' trail blazers ' }))).toBe('Trail Blazers')
    expect(playerBoxTeam(q({ player: 'Anthony Edwards' }))).toBeNull()
    expect(playerBoxTeam(q({ player: '' }))).toBeNull()
    expect(playerBoxTeam(leaders({ player: 'Timberwolves' }))).toBeNull()
  })

  it('Team leaders mode is unchanged: a team there gives its top players', () => {
    expect(buildQuestion(leaders({ team: 'Timberwolves', player: 'Timberwolves', period: 'this season' }))).toBe(
      'Timberwolves points leaders this season',
    )
  })
})

describe('best game (career high)', () => {
  /** A best-game query. */
  const best = (overrides: Partial<QueryState>): QueryState => q({ player: 'LeBron James', view: 'best', ...overrides })

  it('asks for the one game with the most of a stat (checked on StatMuse 2026-12-03)', () => {
    expect(buildQuestion(best({ stat: 'points' }))).toBe('LeBron James most points in a game')
    expect(buildQuestion(best({ stat: 'rebounds', quarter: 'in the 4th quarter' }))).toBe(
      'LeBron James most rebounds in a game in the 4th quarter',
    )
  })

  it('works for a team in the Player box', () => {
    expect(buildQuestion(best({ player: 'Lakers', stat: 'points', period: 'last season' }))).toBe(
      'Lakers most points in a game last season',
    )
  })

  it('needs one stat: "All stats" becomes points', () => {
    expect(buildQuestion(best({ stat: 'stats' }))).toBe('LeBron James most points in a game')
    expect(isRowDefault(best({ stat: 'stats' }), 'stat')).toBe(true)
    expect(resetRow(best({ stat: 'assists' }), 'stat').stat).toBe('points')
  })

  it('keeps "All stats" for when you switch back to averages', () => {
    expect(buildQuestion(q({ player: 'LeBron James', stat: 'stats' }))).toBe('LeBron James stats')
  })

  it('takes every filter, in the usual order', () => {
    const all = { stat: 'points', court: 'on the road', opponent: ['Warriors'], without: ['Anthony Davis'], result: 'in wins', period: 'career' }
    expect(buildQuestion(best(all))).toBe('LeBron James most points in a game on the road vs Warriors without Anthony Davis in wins career')
  })

  it('only applies in player mode', () => {
    expect(buildQuestion(leaders({ view: 'best' }))).toBe('Celtics points leaders')
  })
})

describe('season highs', () => {
  /** A season-high query. */
  const season = (overrides: Partial<QueryState>): QueryState => q({ player: 'LeBron James', view: 'season', ...overrides })

  it('asks for the best game this season (checked on StatMuse 2026-12-04)', () => {
    expect(buildQuestion(season({}))).toBe('LeBron James most points in a game this season')
    expect(buildQuestion(season({ player: 'Lakers' }))).toBe('Lakers most points in a game this season')
  })

  it('can be last season instead', () => {
    expect(buildQuestion(season({ stat: 'three pointers made', result: 'in wins', period: 'last season' }))).toBe(
      'LeBron James most three pointers made in a game in wins last season',
    )
  })

  it('always has a season: other periods and "last N games" fall back to this season', () => {
    expect(buildQuestion(season({ period: 'career' }))).toBe('LeBron James most points in a game this season')
    expect(buildQuestion(season({ period: 'last 5 games' }))).toBe('LeBron James most points in a game this season')
    expect(buildQuestion(season({ lastN: '7' }))).toBe('LeBron James most points in a game this season')
  })

  it('this season is the default, so it needs no reset button', () => {
    expect(isRowDefault(season({}), 'period')).toBe(true)
    expect(isRowDefault(season({ period: 'last season' }), 'period')).toBe(false)
    expect(buildQuestion(resetRow(season({ period: 'last season' }), 'period'))).toBe('LeBron James most points in a game this season')
  })

  it('keeps the other period for when you switch back', () => {
    expect(buildQuestion(q({ player: 'LeBron James', view: 'best', period: 'career' }))).toBe('LeBron James most points in a game career')
  })

  it('takes the other filters, in the usual order', () => {
    expect(buildQuestion(season({ stat: 'rebounds', court: 'on the road' }))).toBe('LeBron James most rebounds in a game on the road this season')
  })

  it('only applies in player mode', () => {
    expect(buildQuestion(leaders({ view: 'season' }))).toBe('Celtics points leaders')
  })
})

describe('SM-23: several names in With, Without and Opponent', () => {
  it('joins the names with "and": one, two, three', () => {
    expect(joinNames([])).toBe('')
    expect(joinNames(['Luka Doncic'])).toBe('Luka Doncic')
    expect(joinNames(['Luka Doncic', 'Kyrie Irving'])).toBe('Luka Doncic and Kyrie Irving')
    expect(joinNames(['Luka Doncic', 'Kyrie Irving', 'Klay Thompson'])).toBe('Luka Doncic, Kyrie Irving and Klay Thompson')
  })

  it('Without with 1, 2 and 3 names', () => {
    const ad = (without: string[]) => buildQuestion(q({ player: 'Anthony Davis', without, period: 'this season' }))
    expect(ad(['Luka Doncic'])).toBe('Anthony Davis stats without Luka Doncic this season')
    expect(ad(['Luka Doncic', 'Kyrie Irving'])).toBe('Anthony Davis stats without Luka Doncic and Kyrie Irving this season')
    expect(ad(['Luka Doncic', 'Kyrie Irving', 'Klay Thompson'])).toBe(
      'Anthony Davis stats without Luka Doncic, Kyrie Irving and Klay Thompson this season',
    )
  })

  it('With with 1, 2 and 3 names', () => {
    const lbj = (withPlayer: string[]) => buildQuestion(q({ player: 'LeBron James', withPlayer, period: 'this season' }))
    expect(lbj(['Luka Doncic'])).toBe('LeBron James stats with Luka Doncic this season')
    expect(lbj(['Luka Doncic', 'Austin Reaves'])).toBe('LeBron James stats with Luka Doncic and Austin Reaves this season')
    expect(lbj(['Luka Doncic', 'Austin Reaves', 'Deandre Ayton'])).toBe(
      'LeBron James stats with Luka Doncic, Austin Reaves and Deandre Ayton this season',
    )
  })

  it('Opponent with 1, 2 and 3 teams, in leaders mode too', () => {
    const lbj = (opponent: string[]) => buildQuestion(q({ player: 'LeBron James', opponent, period: 'last season' }))
    expect(lbj(['Celtics'])).toBe('LeBron James stats vs Celtics last season')
    expect(lbj(['Celtics', 'Knicks'])).toBe('LeBron James stats vs Celtics and Knicks last season')
    expect(lbj(['Celtics', 'Knicks', 'Warriors'])).toBe('LeBron James stats vs Celtics, Knicks and Warriors last season')
    expect(buildQuestion(leaders({ team: 'Lakers', opponent: ['Celtics', 'Knicks'] }))).toBe('Lakers points leaders vs Celtics and Knicks')
  })

  it('all three boxes together, in the order picked', () => {
    expect(
      buildQuestion(q({ player: 'LeBron James', opponent: ['Knicks', 'Celtics'], withPlayer: ['Austin Reaves', 'Luka Doncic'], without: ['Deandre Ayton', 'Marcus Smart'] })),
    ).toBe('LeBron James stats vs Knicks and Celtics with Austin Reaves and Luka Doncic without Deandre Ayton and Marcus Smart')
  })

  it('takes at most 3 names, not the same one twice, nothing empty', () => {
    let list: string[] = []
    for (const name of ['Luka Doncic', 'luka doncic', '  ', 'Kyrie Irving', 'Klay Thompson', 'P.J. Washington']) list = addName(list, name)
    expect(list).toEqual(['Luka Doncic', 'Kyrie Irving', 'Klay Thompson'])
    expect(MAX_NAMES).toBe(3)
    expect(removeName(list, 0)).toEqual(['Kyrie Irving', 'Klay Thompson'])
  })

  it('a box counts once in the filter count and the too-many-filters warning', () => {
    const many = q({ player: 'Celtics', vsPlayer: 'Anthony Edwards', without: ['Jaylen Brown', 'Derrick White'], result: 'in wins', period: 'this season' })
    expect(activeFilterCount(many)).toBe(4)
    expect(tooManyFilters(many)).toBe(true)
    expect(tooManyFilters(q({ vsPlayer: 'Anthony Edwards', without: ['Jaylen Brown', 'Derrick White', 'Al Horford'] }))).toBe(false)
  })

  it('Clear on a box empties the whole list', () => {
    const query = q({ without: ['Luka Doncic', 'Kyrie Irving'] })
    expect(isRowDefault(query, 'without')).toBe(false)
    expect(resetRow(query, 'without').without).toEqual([])
  })
})

describe('SM-30: swap with the With player', () => {
  const avdija = q({
    player: 'Deni Avdija',
    view: 'gamelog',
    withPlayer: ['Ja Morant'],
    without: ['Damian Lillard'],
    period: 'last 10 games',
    stat: 'points',
    quarter: 'in the 4th quarter',
    court: 'at home',
    result: 'in wins',
    opponent: ['Lakers'],
  })

  it('swaps the Player box and the one With player, keeping every other filter', () => {
    const after = swapWith(avdija)
    expect(after).toEqual({ ...avdija, player: 'Ja Morant', withPlayer: ['Deni Avdija'] })
    expect(buildQuestion(swapWith(q({ player: 'Deni Avdija', view: 'gamelog', withPlayer: ['Ja Morant'], without: ['Damian Lillard'], period: 'last 10 games' })))).toBe(
      'Ja Morant game log with Deni Avdija without Damian Lillard last 10 games',
    )
    expect(swapWith(swapWith(avdija))).toEqual(avdija)
    expect(applySwap(avdija, 'with')).toEqual(after)
  })

  it('trims the names', () => {
    expect(swapWith(q({ player: ' Deni Avdija ', withPlayer: [' Ja Morant '] }))).toMatchObject({ player: 'Ja Morant', withPlayer: ['Deni Avdija'] })
  })

  it('is not offered with 0 or 2 With players, a team as Player, an empty Player box, or in Team leaders', () => {
    expect(canSwapWith(avdija)).toBe(true)
    expect(canSwapWith(q({ player: 'Deni Avdija', withPlayer: [] }))).toBe(false)
    expect(canSwapWith(q({ player: 'Deni Avdija', withPlayer: ['  '] }))).toBe(false)
    expect(canSwapWith(q({ player: 'Deni Avdija', withPlayer: ['Ja Morant', 'Damian Lillard'] }))).toBe(false)
    expect(canSwapWith(q({ player: 'Trail Blazers', withPlayer: ['Ja Morant'] }))).toBe(false)
    expect(canSwapWith(q({ player: '', withPlayer: ['Ja Morant'] }))).toBe(false)
    expect(canSwapWith(leaders({ player: 'Deni Avdija', withPlayer: ['Ja Morant'] }))).toBe(false)
    const two = q({ player: 'Deni Avdija', withPlayer: ['Ja Morant', 'Damian Lillard'] })
    expect(swapWith(two)).toBe(two)
  })

  it('the buttons say what you get: Vs first, then With', () => {
    expect(swapChoices(q({ player: 'Luka Doncic', vsPlayer: 'Devin Booker' }))).toEqual([{ kind: 'vs', label: 'Devin Booker vs Luka Doncic' }])
    expect(swapChoices(avdija)).toEqual([{ kind: 'with', label: 'Ja Morant with Deni Avdija' }])
    expect(swapChoices({ ...avdija, vsPlayer: 'Devin Booker' })).toEqual([
      { kind: 'vs', label: 'Devin Booker vs Deni Avdija' },
      { kind: 'with', label: 'Ja Morant with Deni Avdija' },
    ])
    expect(swapChoices(q({ player: 'Deni Avdija' }))).toEqual([])
    expect(applySwap({ ...avdija, vsPlayer: 'Devin Booker' }, 'vs')).toMatchObject({ player: 'Devin Booker', vsPlayer: 'Deni Avdija', withPlayer: ['Ja Morant'] })
  })
})
