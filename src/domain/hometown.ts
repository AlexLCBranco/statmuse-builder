/**
 * SM-33: the NBA teams near where a player is from, for a "His stats vs the
 * Rockets" link on the FROM line. Pure: the hometown's spot on the map comes
 * from `data/places.ts` (synced by `scripts/sync-places.mjs`), the arenas
 * from the table below.
 *
 * Near means the arena is within 100 km of the hometown (chosen in Claude
 * chat; the owner said "the vicinity"). Only the United States and Canada:
 * anywhere else, or a place the lookup could not find, gets no link.
 */

/** A spot on the map, in degrees. */
export interface Spot {
  lat: number
  lon: number
}

/**
 * Each team's arena, by the team's name as the Team box spells it. Read off
 * a map on 2026-12-18; a kilometre off changes nothing at 100 km.
 */
export const ARENAS: Readonly<Record<string, Spot>> = {
  Hawks: { lat: 33.7573, lon: -84.3963 },
  Celtics: { lat: 42.3662, lon: -71.0621 },
  Nets: { lat: 40.6826, lon: -73.9754 },
  Hornets: { lat: 35.2251, lon: -80.8392 },
  Bulls: { lat: 41.8807, lon: -87.6742 },
  Cavaliers: { lat: 41.4965, lon: -81.6882 },
  Mavericks: { lat: 32.7905, lon: -96.8103 },
  Nuggets: { lat: 39.7487, lon: -105.0077 },
  Pistons: { lat: 42.3411, lon: -83.0553 },
  Warriors: { lat: 37.768, lon: -122.3877 },
  Rockets: { lat: 29.7508, lon: -95.3621 },
  Pacers: { lat: 39.764, lon: -86.1555 },
  Clippers: { lat: 33.9447, lon: -118.3414 },
  Lakers: { lat: 34.043, lon: -118.2673 },
  Grizzlies: { lat: 35.1382, lon: -90.0506 },
  Heat: { lat: 25.7814, lon: -80.187 },
  Bucks: { lat: 43.0451, lon: -87.9172 },
  Timberwolves: { lat: 44.9795, lon: -93.2761 },
  Pelicans: { lat: 29.949, lon: -90.0821 },
  Knicks: { lat: 40.7505, lon: -73.9934 },
  Thunder: { lat: 35.4634, lon: -97.5151 },
  Magic: { lat: 28.5392, lon: -81.3839 },
  '76ers': { lat: 39.9012, lon: -75.172 },
  Suns: { lat: 33.4457, lon: -112.0712 },
  'Trail Blazers': { lat: 45.5316, lon: -122.6668 },
  Kings: { lat: 38.5802, lon: -121.4997 },
  Spurs: { lat: 29.427, lon: -98.4375 },
  Raptors: { lat: 43.6435, lon: -79.3791 },
  Jazz: { lat: 40.7683, lon: -111.9011 },
  Wizards: { lat: 38.8981, lon: -77.0209 },
}

/** How far is "near": 100 km. */
export const NEAR_KM = 100

/** Kilometres between two spots, along the Earth's surface. */
export function distanceKm(a: Spot, b: Spot): number {
  const rad = Math.PI / 180
  const dLat = (b.lat - a.lat) * rad
  const dLon = (b.lon - a.lon) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

/** A hometown as the bios write it. */
export interface Place {
  city?: string
  state?: string
  country?: string
}

const NEAR_COUNTRIES = new Set(['USA', 'United States', 'Canada'])

/**
 * The key a hometown is saved under in `data/places.ts`: "Houston, TX, USA".
 * Null for a place outside the United States and Canada, or without a city
 * and state: no link for those, nothing guessed.
 */
export function placeKey(place: Place | undefined): string | null {
  if (!place?.city || !place.state || !place.country || !NEAR_COUNTRIES.has(place.country)) return null
  return `${place.city}, ${place.state}, ${place.country}`
}

/** The teams whose arena is within 100 km of `home`, nearest first. */
export function nearTeams(home: Spot): string[] {
  return Object.entries(ARENAS)
    .map(([team, arena]) => ({ team, km: distanceKm(home, arena) }))
    .filter(({ km }) => km <= NEAR_KM)
    .sort((a, b) => a.km - b.km)
    .map(({ team }) => team)
}
