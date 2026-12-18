import { MAX_KEPT, type RecentSearch, type Saved } from './recent'

/**
 * SM-34: the History page. Every kept search (Recent's 300 and the pinned
 * ones), newest first, grouped by the day it was asked, with a filter.
 * Pure logic; `features/history` draws it.
 */

/** The address of the History page: the builder's address plus this. */
export const HISTORY_HASH = '#history'

export const isHistoryHash = (hash: string): boolean => hash === HISTORY_HASH

/** The browser tab's title on the History page. */
export const HISTORY_TITLE = 'History — StatMuse Builder'

/** One row of the page. */
export interface HistoryRow {
  entry: RecentSearch
  /** Starred (in Pinned): a filled star that unpins, no ✕ (as in Pinned). */
  pinned: boolean
}

/** One day's searches. */
export interface HistoryDay {
  /** "Today", "Yesterday", "Mon 14 Dec", or "Earlier" for searches with no date. */
  label: string
  rows: HistoryRow[]
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Midnight (local time) of the day a moment falls on. */
function dayStart(ms: number): number {
  const d = new Date(ms)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

/** The day's name: "Today", "Yesterday", "Mon 14 Dec" (a year is added when it isn't this year). */
export function dayLabel(at: number, now: number): string {
  const day = dayStart(at)
  const today = dayStart(now)
  if (day === today) return 'Today'
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  if (day === yesterday.getTime()) return 'Yesterday'
  const d = new Date(at)
  const year = d.getFullYear() === new Date(now).getFullYear() ? '' : ` ${d.getFullYear()}`
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}${year}`
}

/** Lower case, no accents ("Jokić" finds "jokic"). */
function plain(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

/** Every word typed must be somewhere in the question, in any order. An empty filter keeps everything. */
export function matchesFilter(question: string, filter: string): boolean {
  const words = plain(filter).split(/\s+/).filter(Boolean)
  const text = plain(question)
  return words.every((word) => text.includes(word))
}

/**
 * Recent and Pinned in one list, newest first. Searches with no date (saved
 * before SM-34) go last, in the order they were in.
 */
export function historyRows(saved: Saved): HistoryRow[] {
  const rows: HistoryRow[] = [
    ...saved.recent.map((entry) => ({ entry, pinned: false })),
    ...saved.pinned.map((entry) => ({ entry, pinned: true })),
  ]
  // Array.sort is stable, so undated rows keep their order. Two undated
  // rows: -Infinity minus -Infinity is NaN, so `|| 0` (keep their order).
  return rows.sort((a, b) => (b.entry.at ?? -Infinity) - (a.entry.at ?? -Infinity) || 0)
}

/** The rows that match the filter, grouped by day, newest day first. */
export function historyDays(saved: Saved, filter: string, now: number): HistoryDay[] {
  const days: HistoryDay[] = []
  for (const row of historyRows(saved)) {
    if (!matchesFilter(row.entry.question, filter)) continue
    const label = row.entry.at === undefined ? 'Earlier' : dayLabel(row.entry.at, now)
    const last = days.at(-1)
    if (last?.label === label) last.rows.push(row)
    else days.push({ label, rows: [row] })
  }
  return days
}

/** The line on top: "214 searches · the last 300 are kept". */
export function historyCount(saved: Saved): string {
  const n = saved.recent.length + saved.pinned.length
  return `${n} ${n === 1 ? 'search' : 'searches'} · the last ${MAX_KEPT} are kept`
}
