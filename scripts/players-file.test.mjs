import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { BIOS, BIOS_SYNCED } from '../src/domain/data/bios'
import { FACES, FACES_SYNCED } from '../src/domain/data/faces'
import { PLAYERS, PLAYERS_SEASON } from '../src/domain/data/players'
import { photoUrl } from '../src/domain/face'
import { playersFile } from './players-file.mjs'

const text = readFileSync(new URL('../data/players.json', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const file = JSON.parse(text)
const player = (name) => file.players.find((p) => p.name === name)

describe('data/players.json, for the owner\'s other apps (SM-42)', () => {
  it('is in step with the app\'s data files (else run: node scripts/players-file.mjs)', () => {
    const updated = [BIOS_SYNCED, FACES_SYNCED].sort().at(-1)
    // Not toBe on the two texts: a failure would print 200 KB.
    expect(playersFile({ players: PLAYERS, season: PLAYERS_SEASON, bios: BIOS, faces: FACES, updated }) === text).toBe(true)
    expect(file.players.map((p) => p.name)).toEqual(PLAYERS)
  })

  it.each(['Victor Wembanyama', 'Darius Acuff Jr.', 'Stephen Curry'])('has what the app has for %s', (name) => {
    const bio = BIOS[name]
    expect(player(name)).toEqual({
      name,
      espn: bio.espn,
      face: photoUrl(FACES[name].photo),
      number: FACES[name].number,
      team: bio.team,
      born: bio.born,
      experience: bio.experience,
      draft: bio.draft,
      from: bio.from,
      ...(bio.debut && { debut: bio.debut }),
      ...(bio.colleges && { colleges: bio.colleges }),
    })
  })

  it('leaves out what a player does not have', () => {
    expect(player('Victor Wembanyama')).not.toHaveProperty('colleges')
    expect(player('Austin Reaves')).not.toHaveProperty('draft')
    // On the roster list but not in the faces file: no picture, no number.
    const made = JSON.parse(playersFile({ players: ['New Player'], season: '2026-27', bios: {}, faces: {}, updated: '2026-12-29' }))
    expect(made.players).toEqual([{ name: 'New Player' }])
  })

  it('has no salary in it', () => {
    expect(text).not.toMatch(/salary|"pay"/i)
  })
})
