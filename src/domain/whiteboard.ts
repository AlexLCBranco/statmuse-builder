import { isBestGame, isLeaders } from './availability'
import { MAX_LAST_N } from './options'
import { activeFilters, buildQuestion, effectivePeriod, effectiveStat, playerBoxTeam, type QueryState } from './query'
import { statmuseUrl } from './slug'

/**
 * SM-12: "Put on whiteboard". The button copies one line of text; pasted on
 * the gauntlet's whiteboard, it becomes a live Stats card (gauntlet GT-35):
 * one row per game and an Average row.
 *
 * The card can only draw a player's last N games, against any team or one
 * team. So the button is on only for that: a roster player (it needs his ESPN
 * id), Averages or Game by game, "last N games", an opponent or none, and no
 * other filter. "This season" and "Any" stay off (owner, 2026-12-12): the card
 * fills up with older seasons' games when this season has too few.
 */

/** What the button says when it is off. */
export const WHITEBOARD_OFF = "The whiteboard card can't show this one yet."
/** What it says after a copy. */
export const WHITEBOARD_COPIED = 'Copied. Paste it on the whiteboard.'

/** Each stat chip as the card names its column (ESPN's labels). Shots made and tried share one "made-tried" column. */
const CARD_STATS: Readonly<Record<string, string>> = {
  points: 'PTS',
  rebounds: 'REB',
  assists: 'AST',
  'field goals attempted': 'FG',
  'field goals made': 'FG',
  'three pointers attempted': '3PT',
  'three pointers made': '3PT',
  steals: 'STL',
  blocks: 'BLK',
  turnovers: 'TO',
  minutes: 'MIN',
}

/** "last 10 games" -> 10; anything else (this season, career, Any) -> null. */
function lastGames(period: string): number | null {
  const match = /^last (\d+) games$/.exec(period)
  const n = match ? Number(match[1]) : NaN
  return n >= 1 && n <= MAX_LAST_N ? n : null
}

/**
 * The text to copy, or null when the card can't draw this question.
 * `espn` is the player's ESPN id (from the roster data), null when unknown:
 * a name not on a roster, or the data still loading.
 */
export function whiteboardPaste(query: QueryState, espn: string | null): string | null {
  if (isLeaders(query) || isBestGame(query) || !espn || playerBoxTeam(query)) return null
  const player = query.player.trim()
  if (!player) return null
  if (activeFilters(query).some((key) => key !== 'opponent' && key !== 'period')) return null
  // The card takes one opponent (SM-23: the box can hold several).
  if (query.opponent.length > 1) return null
  const last = lastGames(effectivePeriod(query))
  if (last === null) return null
  const stat = effectiveStat(query)
  const cardStat = CARD_STATS[stat]
  return JSON.stringify({
    gauntlet: 'stats',
    v: 1,
    espn,
    player,
    ...(query.opponent[0] ? { opp: query.opponent[0] } : {}),
    last,
    // "All stats": left out, so the card shows its usual MIN, PTS, REB, AST.
    ...(cardStat ? { stats: [cardStat] } : {}),
    statmuse: statmuseUrl(buildQuestion(query)),
  })
}
