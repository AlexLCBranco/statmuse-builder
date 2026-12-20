import { defaultPeriod, isBestGame, isGameLog, isLeaders, offersFilter, offersLastN, periodOptions, statOptions, type FilterKey } from './availability'
import { MAX_LAST_N } from './options'
import { exactTeam } from './teamSearch'

export type Mode = 'player' | 'leaders'
export type View = 'averages' | 'gamelog' | 'best' | 'season'

export const VIEWS: readonly View[] = ['averages', 'gamelog', 'best', 'season']

/**
 * Everything the user has chosen. `mode` picks the kind of question: one
 * player's numbers, or a ranked list of a team's leaders. `view` (player mode
 * only) picks averages, one row per game, or the one best game (career or season high). Each mode keeps its own subject:
 * `player` is free text, `team` is a nickname from TEAMS or LEAGUE.
 *
 * Each filter holds the exact question words from `options.ts` ('' = no
 * filter). `lastN` is the custom "last N games" box, kept as a string because
 * it mirrors a text input ('' = empty). `vsPlayer` is a typed player matchup
 * ("vs Kon Knueppel"), free text. `withPlayer` holds teammates who played
 * (SM-20), `without` teammates who sat out (free text) and `opponent` teams
 * (nicknames from TEAMS): each a list of up to MAX_NAMES, in the order picked
 * (SM-23).
 * `rest` is the back-to-back preset.
 */
export interface QueryState {
  mode: Mode
  view: View
  player: string
  team: string
  stat: string
  quarter: string
  court: string
  opponent: string[]
  vsPlayer: string
  withPlayer: string[]
  without: string[]
  rest: string
  period: string
  lastN: string
  result: string
}

/**
 * The button rows: the part of a query that "default selections" saves.
 * `period` and `lastN` go together (the custom "last N games").
 */
export type Selections = Pick<QueryState, 'mode' | 'view' | 'stat' | 'quarter' | 'court' | 'rest' | 'result' | 'period' | 'lastN'>

/** First load: nothing chosen, "All stats", every filter on "Any". */
export const DEFAULT_QUERY: QueryState = {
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
}

/** The stat a mode starts on: leaders and best game need one specific stat. */
export function defaultStat(query: Pick<QueryState, 'mode' | 'view'>): string {
  return isLeaders(query) || isBestGame(query) ? 'points' : 'stats'
}

/** The stat that goes into the question: the chosen one, if this mode offers it. */
export function effectiveStat(query: QueryState): string {
  return statOptions(query).some((o) => o.value === query.stat) ? query.stat : defaultStat(query)
}

/**
 * A typed "last N games" wins over the period chips. A period this mode does
 * not offer counts as "Any".
 */
export function effectivePeriod(query: QueryState): string {
  if (query.lastN && offersLastN(query)) return `last ${query.lastN} games`
  return periodOptions(query).some((o) => o.value === query.period) ? query.period : defaultPeriod(query)
}

/**
 * Switches mode and keeps every filter. Only the stat can change: one the new
 * mode does not offer ("All stats" in leaders mode) becomes "points".
 */
export function setMode(query: QueryState, mode: Mode): QueryState {
  const next = { ...query, mode }
  return { ...next, stat: statOptions(next).some((o) => o.value === query.stat) ? query.stat : 'points' }
}

/**
 * Who the question is about: what's in the Player box (a player, or a team
 * for team stats), or the team in leaders mode.
 */
export function subject(query: QueryState): string {
  return isLeaders(query) ? query.team : query.player.trim()
}

/**
 * The team in the Player box, if it holds one ("timberwolves" -> "Timberwolves"),
 * else null. A team there makes a team-stats question with the usual filters:
 * "Timberwolves stats this season without Anthony Edwards". The question
 * itself needs nothing special; this is for what links to a team page.
 */
export function playerBoxTeam(query: QueryState): string | null {
  return isLeaders(query) ? null : exactTeam(query.player)
}

/**
 * The Swap players button shows only when there are two players to swap:
 * player mode (leaders has no Vs player) with both boxes filled.
 */
export function canSwapPlayers(query: QueryState): boolean {
  return offersFilter(query, 'vsPlayer') && query.player.trim() !== '' && query.vsPlayer.trim() !== ''
}

/**
 * "Luka Doncic stats vs Devin Booker" -> "Devin Booker stats vs Luka Doncic".
 * Only the two boxes change; every other filter stays.
 */
export function swapPlayers(query: QueryState): QueryState {
  if (!canSwapPlayers(query)) return query
  return { ...query, player: query.vsPlayer.trim(), vsPlayer: query.player.trim() }
}

/**
 * SM-30: the With swap shows with exactly one player in With, a player (not
 * a team) in the Player box, in player mode. Two or more With players can't
 * be swapped: which one would lead?
 */
export function canSwapWith(query: QueryState): boolean {
  const withNames = query.withPlayer.map((n) => n.trim()).filter(Boolean)
  return !isLeaders(query) && offersFilter(query, 'withPlayer') && query.player.trim() !== '' && playerBoxTeam(query) === null && withNames.length === 1
}

/**
 * "Deni Avdija stats with Ja Morant" -> "Ja Morant stats with Deni Avdija".
 * Only the two boxes change; every other filter (Without too) stays.
 * Checked on StatMuse 2026-12-17: "Ja Morant game log with Deni Avdija
 * without Damian Lillard last 10 games", "Nikola Jokic stats with Jamal
 * Murray this season" and "Jalen Williams stats with Shai Gilgeous-Alexander
 * last 10 games" all answered for the new main player.
 */
export function swapWith(query: QueryState): QueryState {
  if (!canSwapWith(query)) return query
  const other = query.withPlayer.map((n) => n.trim()).find(Boolean)!
  return { ...query, player: other, withPlayer: [query.player.trim()] }
}

export type SwapKind = 'vs' | 'with'

/** A swap button: which boxes it swaps, and what you get ("Ja Morant with Deni Avdija"). */
export interface SwapChoice {
  kind: SwapKind
  label: string
}

/** The swaps on offer now, Vs first (it was there first). */
export function swapChoices(query: QueryState): SwapChoice[] {
  const choices: SwapChoice[] = []
  const player = query.player.trim()
  if (canSwapPlayers(query)) choices.push({ kind: 'vs', label: `${query.vsPlayer.trim()} vs ${player}` })
  if (canSwapWith(query)) choices.push({ kind: 'with', label: `${swapWith(query).player} with ${player}` })
  return choices
}

export function applySwap(query: QueryState, kind: SwapKind): QueryState {
  return kind === 'vs' ? swapPlayers(query) : swapWith(query)
}

/** Ask and Copy need a subject: a player, or a team in leaders mode. */
export function isReady(query: QueryState): boolean {
  return subject(query) !== ''
}

/** The boxes that hold several names (SM-23). */
export type ListKey = 'opponent' | 'withPlayer' | 'without'
export const LIST_KEYS: readonly ListKey[] = ['opponent', 'withPlayer', 'without']
export const isListKey = (key: string): key is ListKey => (LIST_KEYS as readonly string[]).includes(key)

/**
 * The most names one box takes. StatMuse understood three in each box
 * (checked 2026-12-16: "... without Luka Doncic, Kyrie Irving and Klay
 * Thompson", "... with Luka Doncic, Austin Reaves and Deandre Ayton",
 * "... vs Celtics, Knicks and Warriors last season"); more was not tried.
 */
export const MAX_NAMES = 3

/** "A", "A and B", "A, B and C": the names as the question says them. */
export function joinNames(list: readonly string[]): string {
  const clean = list.map((n) => n.trim()).filter(Boolean)
  if (clean.length <= 1) return clean[0] ?? ''
  return `${clean.slice(0, -1).join(', ')} and ${clean.at(-1)}`
}
const names = joinNames

/**
 * Adds a name to a box's list: trimmed, not twice (any capitals), and no
 * more than MAX_NAMES. Returns the list unchanged when it can't add.
 */
export function addName(list: readonly string[], name: string): string[] {
  const clean = name.trim()
  if (!clean || list.length >= MAX_NAMES) return [...list]
  if (list.some((n) => n.toLowerCase() === clean.toLowerCase())) return [...list]
  return [...list, clean]
}

export function removeName(list: readonly string[], index: number): string[] {
  return list.filter((_, i) => i !== index)
}

/** The filters that are in the question, in order, with the words each adds. */
function filterWords(query: QueryState): [FilterKey, string][] {
  const all: [FilterKey, string][] = [
    ['quarter', query.quarter],
    ['court', query.court],
    ['opponent', names(query.opponent) && `vs ${names(query.opponent)}`],
    ['vsPlayer', query.vsPlayer.trim() && `vs ${query.vsPlayer.trim()}`],
    ['withPlayer', names(query.withPlayer) && `with ${names(query.withPlayer)}`],
    ['without', names(query.without) && `without ${names(query.without)}`],
    ['rest', query.rest],
    ['result', query.result],
    ['period', effectivePeriod(query)],
  ]
  return all.filter(([key, words]) => words !== '' && offersFilter(query, key))
}

/** One piece of the question; the subject piece is styled differently. */
export interface QuestionPart {
  text: string
  isSubject: boolean
}

/**
 * The stat part of the question. Game by game: "game log" for "All stats",
 * "points game log" for one stat. Leaders: "points leaders". Best game:
 * "most points in a game" (StatMuse reads it as a career high, or the best
 * game in the chosen period; a season high always has a season).
 */
function statWords(query: QueryState, stat: string): string {
  if (isLeaders(query)) return `${stat} leaders`
  if (isBestGame(query)) return `most ${stat} in a game`
  if (isGameLog(query)) return stat === defaultStat(query) ? 'game log' : `${stat} game log`
  return stat
}

/**
 * The question in order: subject, stat, quarter, court, opponent team,
 * opponent player, with, without, back-to-back, result, period. StatMuse reads both "vs" parts
 * together ("vs Warriors vs Stephen Curry"), and "with X without Y" together
 * (checked 2026-12-12). Empty and hidden
 * filters are left out; the subject part is always first, even when empty, so
 * the UI can show a placeholder in its place.
 */
export function questionParts(query: QueryState): QuestionPart[] {
  const stat = effectiveStat(query)
  return [
    { text: subject(query), isSubject: true },
    { text: statWords(query, stat), isSubject: false },
    ...filterWords(query).map(([, text]) => ({ text, isSubject: false })),
  ]
}

export function buildQuestion(query: QueryState): string {
  return questionParts(query)
    .map((part) => part.text)
    .filter(Boolean)
    .join(' ')
}

/** The filters (not counting the stat) that are in the question, in order. */
export function activeFilters(query: QueryState): FilterKey[] {
  return filterWords(query).map(([key]) => key)
}

/** How many filters (not counting the stat) are in the question. */
export function activeFilterCount(query: QueryState): number {
  return filterWords(query).length
}

/**
 * A box counts once, however many names it holds.
 * StatMuse loses the thread when a matchup and a missing teammate are stacked
 * with more filters: team + vs player + without + wins got no answer.
 */
export function tooManyFilters(query: QueryState): boolean {
  const keys = filterWords(query).map(([key]) => key)
  return keys.includes('vsPlayer') && keys.includes('without') && keys.length >= 4
}

/** Whether a filter row shows its default, so it needs no reset button. */
export function isRowDefault(query: QueryState, key: FilterKey): boolean {
  if (key === 'stat') return effectiveStat(query) === defaultStat(query)
  if (key === 'period') return effectivePeriod(query) === defaultPeriod(query)
  if (isListKey(key)) return query[key].length === 0
  return query[key].trim() === ''
}

/** Puts one row back to its default; Period also clears "last N". */
export function resetRow(query: QueryState, key: FilterKey): QueryState {
  if (key === 'stat') return { ...query, stat: defaultStat(query) }
  if (key === 'period') return { ...query, period: '', lastN: '' }
  return { ...query, [key]: isListKey(key) ? [] : '' }
}

/**
 * "Clear all": the boxes are emptied and the button rows go back to the
 * user's saved defaults (the factory ones when nothing is saved), but the
 * mode and view stay as they are. A saved stat this mode does not offer
 * becomes the mode's own default.
 */
export function clearAll(query: QueryState, defaults: Selections | null = null): QueryState {
  const next: QueryState = { ...DEFAULT_QUERY, ...defaults, mode: query.mode, view: query.view }
  return { ...next, stat: effectiveStat(next) }
}

/**
 * Cleans what was typed in the "last N games" box: digits only, at least 1,
 * capped at one season. Returns '' when there is no usable number.
 */
export function parseLastN(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  const n = Number(digits)
  if (!digits || n < 1) return ''
  return String(Math.min(n, MAX_LAST_N))
}
