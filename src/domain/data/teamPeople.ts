import type { TeamPeople } from '../teamInfo'

/**
 * Who owns each team and who its general manager is (SM-45). Kept by hand:
 * no free source has it for a script. When you change it, change the date.
 *
 * Checked against the teams' own pages and the 2026-27 media guides of the
 * Pacers and the Thunder (both list all 30 teams), then against Salary
 * Swish's staff pages and the news, because the guides are out of date for
 * some teams. A team has no `manager` here when nobody has that job title
 * (its president of basketball picks the players: 76ers, Bulls, Celtics,
 * Hawks, Hornets, Knicks, Nuggets, Pelicans, Pistons), when the job is empty
 * (Bucks, since 2026-12-22) or when it is unclear (Clippers: people are
 * suspended and others fill in).
 */
export const TEAM_PEOPLE_CHECKED = '2026-12-30'

export const TEAM_PEOPLE: Readonly<Record<string, TeamPeople>> = {
  '76ers': { owner: 'Josh Harris and David Blitzer' },
  Bucks: { owner: 'Wes Edens and Jimmy Haslam' },
  Bulls: { owner: 'Jerry Reinsdorf' },
  Cavaliers: { owner: 'Dan Gilbert', manager: 'Brandon Weems' },
  Celtics: { owner: 'Bill Chisholm' },
  Clippers: { owner: 'Steve Ballmer' },
  Grizzlies: { owner: 'Robert Pera', manager: 'Zach Kleiman' },
  Hawks: { owner: 'Tony Ressler' },
  Heat: { owner: 'Micky Arison', manager: 'Andy Elisburg' },
  Hornets: { owner: 'Rick Schnall and Gabe Plotkin' },
  Jazz: { owner: 'Ryan Smith', manager: 'Justin Zanik' },
  Kings: { owner: 'Vivek Ranadivé', manager: 'Scott Perry' },
  Knicks: { owner: 'James Dolan' },
  Lakers: { owner: 'Mark Walter', manager: 'Rob Pelinka' },
  Magic: { owner: 'Dan DeVos and his family', manager: 'Anthony Parker' },
  Mavericks: { owner: 'Patrick Dumont', manager: 'Mike Schmitz' },
  Nets: { owner: 'Joe Tsai', manager: 'Sean Marks' },
  Nuggets: { owner: 'Stan Kroenke' },
  Pacers: { owner: 'Herb Simon', manager: 'Chad Buchanan' },
  Pelicans: { owner: 'Gayle Benson' },
  Pistons: { owner: 'Tom Gores' },
  Raptors: { owner: 'Maple Leaf Sports & Entertainment (a company)', manager: 'Bobby Webster' },
  Rockets: { owner: 'Tilman Fertitta', manager: 'Rafael Stone' },
  Spurs: { owner: 'Peter J. Holt', manager: 'Brian Wright' },
  Suns: { owner: 'Mat Ishbia', manager: 'Brian Gregory' },
  Thunder: { owner: 'Clay Bennett and his group', manager: 'Sam Presti' },
  Timberwolves: { owner: 'Marc Lore and Alex Rodriguez', manager: 'Matt Lloyd' },
  'Trail Blazers': { owner: 'Tom Dundon', manager: 'Joe Cronin' },
  Warriors: { owner: 'Joe Lacob and Peter Guber', manager: 'Mike Dunleavy Jr.' },
  Wizards: { owner: 'Ted Leonsis', manager: 'Will Dawkins' },
}
