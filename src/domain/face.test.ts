import { describe, expect, it } from 'vitest'

import { bioPlayer } from './bio'
import { FACES } from './data/faces'
import { PLAYERS } from './data/players'
import { LEAGUE_LOGO, logoUrl, photoUrl, pictureFor, pictureSlot, shirtNumber } from './face'
import { DEFAULT_QUERY, type QueryState } from './query'

const q = (changes: Partial<QueryState>): QueryState => ({ ...DEFAULT_QUERY, ...changes })
/** What the question box shows for a name typed in the Player box. */
const picture = (typed: string) => {
  const query = q({ player: typed })
  return pictureFor(query, bioPlayer(query, PLAYERS), FACES)
}

describe('the photo and shirt number (SM-21)', () => {
  it('three real players: two on a roster, one retired', () => {
    expect(picture('franz wagner')).toEqual({
      kind: 'player',
      src: 'https://a.espncdn.com/combiner/i?img=/i/headshots/nba/players/full/4566434.png&w=192&h=140',
      alt: 'Photo of Franz Wagner',
      number: '#22',
    })
    expect(picture('LeBron James')).toEqual({
      kind: 'player',
      src: 'https://a.espncdn.com/combiner/i?img=/i/headshots/nba/players/full/1966.png&w=192&h=140',
      alt: 'Photo of LeBron James',
      number: '#23',
    })
    // Retired: on no roster, so no photo and no number (never invented).
    expect(picture('Kobe Bryant')).toBeNull()
  })

  it('a roster player ESPN has no photo or number for shows nothing', () => {
    expect(FACES['Rafael Castro']).toEqual({})
    expect(picture('Rafael Castro')).toBeNull()
  })

  it('a photo with no number, or a number with no photo, shows what there is', () => {
    const query = q({ player: 'x' })
    expect(pictureFor(query, 'A', { A: { photo: '1' } })).toEqual({ kind: 'player', src: photoUrl('1'), alt: 'Photo of A', number: null })
    expect(pictureFor(query, 'A', { A: { number: '0' } })).toEqual({ kind: 'player', src: null, alt: 'Photo of A', number: '#0' })
  })

  it('nothing while typing, before the data loads, or for a team in the Player box', () => {
    expect(picture('franz wag')).toBeNull()
    expect(picture('Magic')).toBeNull()
    expect(pictureFor(q({ player: 'Franz Wagner' }), 'Franz Wagner', null)).toBeNull()
  })

  it('"#00" keeps both zeros', () => {
    expect(shirtNumber({ number: '00' })).toBe('#00')
    expect(shirtNumber({})).toBeNull()
  })
})

describe('the team logo in Team leaders (SM-21)', () => {
  it('shows the team logo, with no number', () => {
    expect(pictureFor(q({ mode: 'leaders', team: 'Celtics' }), null, FACES)).toEqual({
      kind: 'team',
      src: 'https://a.espncdn.com/combiner/i?img=/i/teamlogos/nba/500/bos.png&w=128&h=128',
      alt: 'Celtics logo',
      number: null,
    })
  })

  it('uses ESPN short names where they differ from the NBA', () => {
    expect(logoUrl('Warriors')).toContain('/500/gs.png')
    expect(logoUrl('Jazz')).toContain('/500/utah.png')
    expect(logoUrl('Wizards')).toContain('/500/wsh.png')
    expect(logoUrl('Trail Blazers')).toContain('/500/por.png')
  })

  it('no team: no logo', () => {
    expect(pictureFor(q({ mode: 'leaders', team: '' }), null, FACES)).toBeNull()
    expect(logoUrl('NBA')).toBeNull()
  })

  it('League (NBA): the NBA logo, with no number (SM-25)', () => {
    expect(pictureFor(q({ mode: 'leaders', team: 'NBA' }), null, FACES)).toEqual({
      kind: 'league',
      src: 'https://a.espncdn.com/combiner/i?img=/i/teamlogos/leagues/500/nba.png&w=128&h=128',
      alt: 'NBA logo',
      number: null,
    })
    expect(LEAGUE_LOGO).toContain('/i/teamlogos/leagues/500/nba.png')
    // In Player mode "NBA" is just text: no league logo.
    expect(pictureFor(q({ player: 'NBA' }), null, FACES)).toBeNull()
  })
})

describe('room for the picture, kept from the first paint (SM-21)', () => {
  it('for a roster player or a team logo, before any data loads', () => {
    expect(pictureSlot(q({ player: 'Franz Wagner' }), 'Franz Wagner')).toBe(true)
    expect(pictureSlot(q({ player: 'Kobe Bryant' }), null)).toBe(false)
    expect(pictureSlot(q({ mode: 'leaders', team: 'Celtics' }), null)).toBe(true)
    expect(pictureSlot(q({ mode: 'leaders', team: '' }), null)).toBe(false)
    expect(pictureSlot(q({ mode: 'leaders', team: 'NBA' }), null)).toBe(true)
  })
})
