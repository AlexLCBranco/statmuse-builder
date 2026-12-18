import { describe, expect, it } from 'vitest'

import { bioDetails, hometownLinks, withPlaces, type Bio } from './bio'
import { PLACES } from './data/places'
import { ARENAS, distanceKm, nearTeams, placeKey } from './hometown'
import { TEAM_TRICODES } from './rotations'

// Saved spots, as the place lookup gave them on 2026-12-18.
const HOUSTON = { lat: 29.7633, lon: -95.3633 }
const ARLINGTON_HEIGHTS = { lat: 42.0884, lon: -87.9806 }
const COMPTON = { lat: 33.8958, lon: -118.2201 }
const LUBBOCK = { lat: 33.5779, lon: -101.8552 }

describe('nearTeams (SM-33)', () => {
  it('Houston, TX: the Rockets', () => {
    expect(nearTeams(HOUSTON)).toEqual(['Rockets'])
  })

  it('a suburb within 100 km: that team (Arlington Heights, IL, about 35 km from the Bulls)', () => {
    expect(distanceKm(ARLINGTON_HEIGHTS, ARENAS.Bulls!)).toBeGreaterThan(25)
    expect(nearTeams(ARLINGTON_HEIGHTS)).toEqual(['Bulls'])
  })

  it('the Los Angeles area: Lakers and Clippers, nearest first', () => {
    expect(nearTeams(COMPTON).sort()).toEqual(['Clippers', 'Lakers'])
  })

  it('300 km or more from any arena: nothing', () => {
    expect(Math.min(...Object.values(ARENAS).map((arena) => distanceKm(LUBBOCK, arena)))).toBeGreaterThan(300)
    expect(nearTeams(LUBBOCK)).toEqual([])
  })

  it('the arena table has the 30 teams, as the Team box spells them', () => {
    expect(Object.keys(ARENAS).sort()).toEqual(Object.keys(TEAM_TRICODES).sort())
  })
})

describe('placeKey (SM-33)', () => {
  it('the United States and Canada only', () => {
    expect(placeKey({ city: 'Houston', state: 'TX', country: 'USA' })).toBe('Houston, TX, USA')
    expect(placeKey({ city: 'Thornhill', state: 'ON', country: 'Canada' })).toBe('Thornhill, ON, Canada')
    expect(placeKey({ city: 'Paris', country: 'France' })).toBeNull()
    expect(placeKey({ country: 'USA' })).toBeNull()
    expect(placeKey(undefined)).toBeNull()
  })
})

describe('the FROM line links (SM-33)', () => {
  const fox: Bio = { team: 'SAS', from: { city: 'Houston', state: 'TX', country: 'USA' } }

  it('the question for one player, built as the builder builds it', () => {
    const [link] = hometownLinks("De'Aaron Fox", { ...fox, home: HOUSTON })
    expect(link).toEqual({
      text: 'His stats vs the Rockets',
      href: 'https://www.statmuse.com/nba/ask/deaaron-fox-stats-vs-rockets',
      title: "Ask StatMuse: De'Aaron Fox stats vs Rockets",
    })
  })

  it('a Rockets player from Houston still gets it', () => {
    expect(hometownLinks('X', { team: 'HOU', home: HOUSTON }).map((l) => l.text)).toEqual(['His stats vs the Rockets'])
  })

  it('a player from abroad, or a place the lookup could not find: no link', () => {
    const places = { 'Houston, TX, USA': HOUSTON, 'Paris, , France': HOUSTON }
    const merged = withPlaces(
      { fox, wemby: { from: { city: 'Paris', country: 'France' } }, york: { from: { city: 'York', state: 'ME', country: 'USA' } } },
      places,
    )
    expect(merged.fox!.home).toEqual(HOUSTON)
    expect(hometownLinks('W', merged.wemby!)).toEqual([])
    expect(hometownLinks('Y', merged.york!)).toEqual([])
  })

  it('the FROM row of the details carries the links, after the place', () => {
    const from = bioDetails({ ...fox, home: HOUSTON }, 2027, '2026-12-18', "De'Aaron Fox").find((d) => d.label === 'From')
    expect(from).toMatchObject({ text: 'Houston, TX.' })
    expect(from!.links!.map((l) => l.text)).toEqual(['His stats vs the Rockets'])
    expect(bioDetails(fox, 2027, '2026-12-18', "De'Aaron Fox").find((d) => d.label === 'From')!.links).toBeUndefined()
  })

  it('the synced spots are all in the US or Canada', () => {
    expect(Object.keys(PLACES).length).toBeGreaterThan(250)
    for (const [key, spot] of Object.entries(PLACES)) {
      expect(key).toMatch(/, (USA|Canada)$/)
      expect(spot.lat, key).toBeGreaterThan(17)
      expect(spot.lon, key).toBeLessThan(-50)
    }
    expect(nearTeams(PLACES['Houston, TX, USA']!)).toEqual(['Rockets'])
  })
})
