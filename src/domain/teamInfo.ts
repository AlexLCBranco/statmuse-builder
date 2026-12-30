import { isLeaders } from './availability'
import { ordinal, shortDate } from './bio'
import { logoUrl } from './face'
import { TEAMS } from './options'
import { playerBoxTeam, type QueryState } from './query'
import { TEAM_TRICODES } from './rotations'

/**
 * A team's line (SM-45): its record, its place and its coach, with the rest
 * in the details box. The numbers come from ESPN (`data/teamInfo.ts`), the
 * owner and the general manager from a list kept by hand
 * (`data/teamPeople.ts`). What is not known is left out, never guessed.
 */
export interface TeamInfo {
  wins: number
  losses: number
  /** 1 to 15 in its conference. */
  place: number
  conference: 'East' | 'West'
  /** Wins-losses: "11-4". */
  home?: string
  away?: string
  lastTen?: string
  /** 6: won the last 6; -2: lost the last 2. */
  streak?: number
  coach?: string
  arena?: { name: string; city?: string }
}

export interface TeamPeople {
  owner?: string
  /** Missing: nobody has this job title now, or the sources do not agree. */
  manager?: string
}

/** The team the question is about: picked in Team leaders, or typed in the Player box. Null: none, or the league. */
export function lineTeam(query: QueryState): string | null {
  const team = isLeaders(query) ? query.team : playerBoxTeam(query)
  return team !== null && TEAMS.includes(team) ? team : null
}

/** One piece of the line, with its story for the hover. */
export interface TeamPart {
  key: 'team' | 'record' | 'coach'
  text: string
  title: string
}

/** The team's logo on ESPN's image server. */
export const teamLogo = (team: string): string | null => logoUrl(team)

const games = (n: number): string => `${n} ${n === 1 ? 'game' : 'games'}`

/** "11-4" -> "Won 11, lost 4". */
function wonLost(record: string): string | null {
  const [, won, lost] = /^(\d+)-(\d+)$/.exec(record) ?? []
  return won && lost ? `Won ${won}, lost ${lost}` : null
}

/** 6 -> "Won the last 6 games in a row", -1 -> "Lost the last game". */
export function streakText(streak: number): string {
  const n = Math.abs(streak)
  const did = streak > 0 ? 'Won' : 'Lost'
  return n === 1 ? `${did} the last game` : `${did} the last ${n} games in a row`
}

const arenaText = (team: string, arena: NonNullable<TeamInfo['arena']>): string =>
  `The ${team} play at home in ${arena.name}${arena.city ? `, in ${arena.city}` : ''}.`

function recordText(team: string, info: TeamInfo): string {
  return `The ${team} won ${games(info.wins)} and lost ${info.losses}. They are ${ordinal(info.place)} of the 15 teams in the ${info.conference}.`
}

/** One line of the details box. */
export interface TeamDetail {
  label: string
  text: string
}

/** The owner and the general manager, with the day the list was checked. */
function peopleDetails(people: TeamPeople | undefined, checked: string): TeamDetail[] {
  const when = ` (checked ${shortDate(checked)})`
  return [
    ...(people?.owner ? [{ label: 'Owner', text: `${people.owner}${when}` }] : []),
    ...(people?.manager ? [{ label: 'Manager', text: `${people.manager}, the general manager: picks the players${when}` }] : []),
  ]
}

/** "GSW · 16-17 · 11th West · Coach Steve Kerr"; no coach known: without him. */
export function teamParts(team: string, info: TeamInfo, people: TeamPeople | undefined, checked: string): TeamPart[] {
  const more = [
    info.home && wonLost(info.home) && `At home: ${wonLost(info.home)!.toLowerCase()}.`,
    info.away && wonLost(info.away) && `Away: ${wonLost(info.away)!.toLowerCase()}.`,
    info.lastTen && wonLost(info.lastTen) && `Last 10 games: ${wonLost(info.lastTen)!.toLowerCase()}.`,
    info.streak && `${streakText(info.streak)}.`,
  ].filter(Boolean)
  const parts: TeamPart[] = [
    { key: 'team', text: TEAM_TRICODES[team] ?? team, title: info.arena ? arenaText(team, info.arena) : `The ${team}` },
    { key: 'record', text: `${info.wins}-${info.losses} · ${ordinal(info.place)} ${info.conference}`, title: [recordText(team, info), ...more].join(' ') },
  ]
  if (info.coach) {
    const who = peopleDetails(people, checked).map((detail) => `${detail.label}: ${detail.text}.`)
    parts.push({ key: 'coach', text: `Coach ${info.coach}`, title: [`${info.coach} is the head coach.`, ...who].join(' ') })
  }
  return parts
}

/** Everything in whole words, for the box; `synced` is the day the numbers are from. */
export function teamDetails(team: string, info: TeamInfo, people: TeamPeople | undefined, checked: string, synced: string): TeamDetail[] {
  const row = (label: string, text: string | number | null | undefined | false): TeamDetail[] => (text ? [{ label, text: `${text}.` }] : [])
  return [
    { label: 'Record', text: `${recordText(team, info)} Counted on ${shortDate(synced)}.` },
    ...row('Home', info.home && wonLost(info.home)),
    ...row('Away', info.away && wonLost(info.away)),
    ...row('Last 10', info.lastTen && wonLost(info.lastTen)),
    ...row('Now', info.streak && streakText(info.streak)),
    ...row('Coach', info.coach),
    ...peopleDetails(people, checked).map((detail) => ({ ...detail, text: `${detail.text}.` })),
    ...(info.arena ? [{ label: 'Arena', text: arenaText(team, info.arena) }] : []),
  ]
}
