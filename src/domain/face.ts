import { isLeaders, isLeague } from './availability'
import { TEAM_TRICODES } from './rotations'
import type { QueryState } from './query'

/**
 * The picture in the question box (SM-21): the player's photo and shirt
 * number, or in Team leaders mode the team's logo. Everything comes from
 * ESPN (see `data/faces.ts`), the same free source as the background line;
 * a photo or number ESPN does not have is left out, never guessed.
 */

/** One roster player, as synced. */
export interface Face {
  /** His shirt number now, as ESPN writes it ("22", "0", "00"). Missing: ESPN has none. */
  number?: string
  /** His ESPN id, set only when ESPN has his photo. */
  photo?: string
}

/** What the box shows: a photo and a number (either may be missing), or a logo. */
export interface Picture {
  /** A player's photo, a team's logo, or the NBA's logo for League (NBA) (logos: square, shown whole). */
  kind: 'player' | 'team' | 'league'
  /** The image's address, or null: no photo, so only the number shows. */
  src: string | null
  /** Words for screen readers and for when the image does not load. */
  alt: string
  /** "#22", or null: no number (always null for a team). */
  number: string | null
}

/** ESPN's image server, which also shrinks a picture to the size asked (a 28 KB photo instead of 194 KB). */
const SMALL = 'https://a.espncdn.com/combiner/i?img='

/** His photo on ESPN, at twice the size it is shown (sharp on a phone's screen). */
export function photoUrl(espnId: string): string {
  return `${SMALL}/i/headshots/nba/players/full/${espnId}.png&w=192&h=140`
}

/** ESPN's short team names where they differ from the NBA's ("GSW" is "gs" there). */
const ESPN_TEAM: Readonly<Record<string, string>> = { GSW: 'gs', SAS: 'sa', NYK: 'ny', NOP: 'no', UTA: 'utah', WAS: 'wsh' }

/** The team's logo on ESPN, or null for a name that is not one of the 30 teams. */
export function logoUrl(team: string): string | null {
  const code = TEAM_TRICODES[team]
  if (!code) return null
  return `${SMALL}/i/teamlogos/nba/500/${ESPN_TEAM[code] ?? code.toLowerCase()}.png&w=128&h=128`
}

/** The NBA's logo (SM-25), from the same image server and at the same size as a team's. */
export const LEAGUE_LOGO = `${SMALL}/i/teamlogos/leagues/500/nba.png&w=128&h=128`

/** "#22", or null when the number is not known. */
export function shirtNumber(face: Face | null | undefined): string | null {
  return face?.number ? `#${face.number}` : null
}

/**
 * Whether the question box keeps room for a picture: a roster player
 * (`player`, from `bioPlayer`) or a team's logo. Known from the first
 * paint, before the data loads, so the question never re-wraps when the
 * picture lands.
 */
export function pictureSlot(query: QueryState, player: string | null): boolean {
  return isLeaders(query) ? isLeague(query) || logoUrl(query.team) !== null : player !== null
}

/**
 * The picture for the question box, or null: nothing to show.
 * - Team leaders with a team: its logo; with League (NBA): the NBA's logo.
 * - A roster player (`player`, from `bioPlayer`): his photo and number,
 *   each only when ESPN has it; null when it has neither.
 */
export function pictureFor(query: QueryState, player: string | null, faces: Readonly<Record<string, Face>> | null): Picture | null {
  // SM-25: League (NBA) shows the NBA's logo where a team's would be.
  if (isLeague(query)) return { kind: 'league', src: LEAGUE_LOGO, alt: 'NBA logo', number: null }
  if (isLeaders(query)) {
    const src = logoUrl(query.team)
    return src ? { kind: 'team', src, alt: `${query.team} logo`, number: null } : null
  }
  if (!player || !faces) return null
  const face = faces[player]
  const number = shirtNumber(face)
  if (!face?.photo && !number) return null
  return { kind: 'player', src: face?.photo ? photoUrl(face.photo) : null, alt: `Photo of ${player}`, number }
}
