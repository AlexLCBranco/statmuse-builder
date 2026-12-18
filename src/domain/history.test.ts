import { describe, expect, it } from 'vitest'

import { dayLabel, historyCount, historyDays, historyRows, isHistoryHash, matchesFilter } from './history'
import { DEFAULT_QUERY } from './query'
import type { RecentSearch, Saved } from './recent'

/** Friday 18 Dec 2026, 15:00 local time. */
const NOW = new Date(2026, 11, 18, 15, 0).getTime()
const at = (month: number, day: number, hour = 12, year = 2026) => new Date(year, month - 1, day, hour).getTime()
const entry = (question: string, when?: number): RecentSearch =>
  when === undefined ? { question, query: DEFAULT_QUERY } : { question, query: DEFAULT_QUERY, at: when }

describe('dayLabel', () => {
  it('says Today, Yesterday, then the weekday and date', () => {
    expect(dayLabel(at(12, 18, 0), NOW)).toBe('Today')
    expect(dayLabel(at(12, 18, 23), NOW)).toBe('Today')
    expect(dayLabel(at(12, 17, 23), NOW)).toBe('Yesterday')
    expect(dayLabel(at(12, 17, 0), NOW)).toBe('Yesterday')
    expect(dayLabel(at(12, 14), NOW)).toBe('Mon 14 Dec')
    expect(dayLabel(at(11, 1), NOW)).toBe('Sun 1 Nov')
  })

  it('adds the year for another year', () => {
    expect(dayLabel(at(12, 31, 12, 2025), NOW)).toBe('Wed 31 Dec 2025')
  })

  it('Yesterday across a month and a year', () => {
    expect(dayLabel(at(12, 31, 20, 2025), new Date(2026, 0, 1, 9).getTime())).toBe('Yesterday')
  })
})

describe('matchesFilter', () => {
  const q = 'Nikola Jokić points vs Lakers last 10 games'

  it('finds a word anywhere in the question, any case, no accents needed', () => {
    expect(matchesFilter(q, 'jokic')).toBe(true)
    expect(matchesFilter(q, 'LAKERS')).toBe(true)
    expect(matchesFilter(q, 'games')).toBe(true)
    expect(matchesFilter(q, 'celtics')).toBe(false)
  })

  it('every word must be there, in any order', () => {
    expect(matchesFilter(q, 'lakers jokic')).toBe(true)
    expect(matchesFilter(q, 'lakers curry')).toBe(false)
  })

  it('an empty filter keeps everything', () => {
    expect(matchesFilter(q, '')).toBe(true)
    expect(matchesFilter(q, '   ')).toBe(true)
  })
})

describe('historyRows / historyDays', () => {
  const saved: Saved = {
    recent: [entry('today late', at(12, 18, 14)), entry('today early', at(12, 18, 9)), entry('mon', at(12, 14)), entry('old one'), entry('old two')],
    pinned: [entry('pinned yesterday', at(12, 17)), entry('pinned old')],
  }

  it('puts Recent and Pinned together, newest first, undated last in their order', () => {
    expect(historyRows(saved).map((r) => [r.entry.question, r.pinned])).toEqual([
      ['today late', false],
      ['today early', false],
      ['pinned yesterday', true],
      ['mon', false],
      ['old one', false],
      ['old two', false],
      ['pinned old', true],
    ])
  })

  it('groups by day', () => {
    expect(historyDays(saved, '', NOW).map((d) => [d.label, d.rows.map((r) => r.entry.question)])).toEqual([
      ['Today', ['today late', 'today early']],
      ['Yesterday', ['pinned yesterday']],
      ['Mon 14 Dec', ['mon']],
      ['Earlier', ['old one', 'old two', 'pinned old']],
    ])
  })

  it('the filter drops rows and empty days', () => {
    expect(historyDays(saved, 'early', NOW).map((d) => [d.label, d.rows.map((r) => r.entry.question)])).toEqual([['Today', ['today early']]])
    expect(historyDays(saved, 'jokic', NOW)).toEqual([])
    expect(historyDays({ recent: [], pinned: [] }, '', NOW)).toEqual([])
  })
})

describe('historyCount', () => {
  it('counts every kept search', () => {
    expect(historyCount({ recent: [entry('a'), entry('b')], pinned: [entry('c')] })).toBe('3 searches · the last 300 are kept')
    expect(historyCount({ recent: [entry('a')], pinned: [] })).toBe('1 search · the last 300 are kept')
  })
})

describe('isHistoryHash', () => {
  it('is the History page only for #history', () => {
    expect(isHistoryHash('#history')).toBe(true)
    expect(isHistoryHash('')).toBe(false)
    expect(isHistoryHash('#other')).toBe(false)
  })
})
