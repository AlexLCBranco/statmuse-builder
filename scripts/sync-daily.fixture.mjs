// Made-up answers for sync-daily.test.mjs: loaded before a sync script
// (node --import), it answers instead of ESPN, NBA.com and CraftedNBA.
// 30 teams with 2 players each. FIXTURE is the kind of day:
//   normal   every player on his own team
//   trade    player 1 is on team 2 now, and NBA.com's list does not answer
//   half     half of the rosters are empty
//   down     ESPN answers 500 for one player
const CODES = ['ATL', 'BOS', 'BKN', 'CHA', 'CHI', 'CLE', 'DAL', 'DEN', 'DET', 'GSW', 'HOU', 'IND', 'LAC', 'LAL', 'MEM', 'MIA', 'MIL', 'MIN', 'NOP', 'NYK', 'OKC', 'ORL', 'PHI', 'PHX', 'POR', 'SAC', 'SAS', 'TOR', 'UTA', 'WAS']
const day = process.env.FIXTURE ?? 'normal'
const CORE = 'http://sports.core.api.espn.com/v2/sports/basketball/leagues/nba'
const season = { year: 2027, displayName: '2026-27' }
const teamOf = (id) => (day === 'trade' && id === 1 ? 2 : Math.ceil(id / 2))
const name = (id) => `First Player${String.fromCharCode(97 + (id % 26), 97 + Math.floor(id / 26))}`
const team = (id) => ({ id: String(id), abbreviation: CODES[id - 1], name: `Team ${id}`, displayName: `City Team ${id}` })

const roster = (id) => ({
  season,
  coach: [{ firstName: 'Coach', lastName: `Of${id}` }],
  athletes: Array.from({ length: 60 }, (_, i) => i + 1)
    .filter((player) => teamOf(player) === id && !(day === 'half' && id > 15))
    .map((player) => ({ id: String(player), fullName: name(player), jersey: String(player), headshot: { href: `https://a.espncdn.com/i/headshots/nba/players/full/${player}.png` } })),
})
const standings = {
  children: ['East', 'West'].map((abbreviation, c) => ({
    abbreviation,
    standings: { entries: Array.from({ length: 15 }, (_, i) => ({ team: team(c * 15 + i + 1), stats: [{ name: 'wins', value: 30 - i }, { name: 'losses', value: i }, { name: 'playoffSeed', value: i + 1 }] })) },
  })),
}
const athlete = (id) => ({
  birthPlace: { city: 'Paris', country: 'France' },
  dateOfBirth: '2000-01-01T08:00Z',
  experience: { years: 3 },
  draft: { year: 2023, round: 1, selection: id, team: { $ref: `${CORE}/teams/${teamOf(id)}` } },
  contract: { salary: 1_000_000 * id, yearsRemaining: 2, season: { $ref: `${CORE}/seasons/2027` } },
})

function answer(url) {
  const id = Number(url.match(/(?:teams|athletes)\/(\d+)/)?.[1])
  if (url.includes('craftednba.com')) return new Response('<title>nobody</title>')
  if (url.includes('stats.nba.com')) return day === 'trade' ? new Response('no', { status: 403 }) : { NBA_Player_Movement: { rows: [] } }
  if (url.endsWith('/standings')) return standings
  if (url.endsWith('/roster')) return roster(id)
  if (url.endsWith('/schedule'))
    return { events: [{ competitions: [{ venue: { fullName: `Arena ${id}` }, competitors: [{ homeAway: 'home', team: { id: String(id) } }] }] }] }
  if (url.endsWith('/teams')) return { sports: [{ leagues: [{ teams: CODES.map((_, i) => ({ team: team(i + 1) })) }] }] }
  if (url.includes('/statisticslog')) return { entries: [{ season: { $ref: `${CORE}/seasons/2027` }, statistics: [{ type: 'team', team: { $ref: `${CORE}/teams/${teamOf(id)}` } }] }] }
  if (url.includes('/athletes/')) return day === 'down' && id === 7 ? new Response('no', { status: 500 }) : athlete(id)
  if (url.includes('/teams/')) return team(id)
  throw new Error(`No made-up answer for ${url}`)
}

globalThis.fetch = async (url) => {
  const given = answer(String(url))
  return given instanceof Response ? given : Response.json(given)
}
// The scripts wait between tries; here nothing is worth waiting for.
const realTimeout = globalThis.setTimeout
globalThis.setTimeout = (fn, ms, ...rest) => realTimeout(fn, ms > 5000 ? ms : 0, ...rest)
