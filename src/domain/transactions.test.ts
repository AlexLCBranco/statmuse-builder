import { describe, expect, it } from 'vitest'

import { bioDetails, withBbref, withStints, type Bio } from './bio'
import { BBREF_IDS } from './data/bbref'
import { BIOS } from './data/bios'
import { PLAYERS } from './data/players'
import { STINTS } from './data/stints'
import { isBbrefId, movesLink, MOVES_TEXT, nameKey } from './transactions'

const page = (id: string) => `https://www.basketball-reference.com/players/${id[0]}/${id}.html#all_transactions`

describe('the link to every trade and signing (SM-32)', () => {
  // The three players scripts/check-sites.mjs opens on the live site.
  it.each([
    ['James Harden', 'hardeja01'], // a long career with many trades
    ['Stephen Curry', 'curryst01'], // one team only
    ['Fred VanVleet', 'vanvlfr01'], // not drafted
  ])("opens %s's Transactions right on his page", (name, id) => {
    expect(BBREF_IDS[name]).toBe(id)
    const link = movesLink(name, id)
    expect(link.href).toBe(page(id))
    expect(link.text).toBe('Every trade and signing, in full')
    expect(link.title).toContain(name)
  })

  it('without an id, it is the site search for his name', () => {
    const link = movesLink('Ronald Holland II', undefined)
    expect(link.href).toBe('https://www.basketball-reference.com/search/search.fcgi?search=Ronald+Holland+II')
    expect(link.title).toBe('Basketball-Reference: pick Ronald Holland II in the list, then scroll down to Transactions.')
  })

  it('never builds an address from something that is not an id', () => {
    expect(movesLink('X', '../evil').href).toContain('/search/')
    expect(isBbrefId('jamesle01')).toBe(true)
    expect(isBbrefId('jamesle1')).toBe(false)
    expect(isBbrefId('James01')).toBe(false)
  })
})

describe('matching names between the sites (SM-32)', () => {
  it('ignores accents, dots, dashes and Jr.', () => {
    expect(nameKey('Luka Dončić')).toBe(nameKey('Luka Doncic'))
    expect(nameKey('A.J. Green')).toBe(nameKey('AJ Green'))
    expect(nameKey('Jaren Jackson Jr.')).toBe('jaren jackson')
    expect(nameKey("De'Aaron Fox")).toBe('deaaron fox')
    expect(nameKey('Shai Gilgeous-Alexander')).toBe('shai gilgeous alexander')
  })

  it('the synced ids are for roster players, and almost all of them have one', () => {
    for (const [name, id] of Object.entries(BBREF_IDS)) expect(isBbrefId(id), name).toBe(true)
    // The rosters change every day (SM-47) and this list only by hand, so a few may differ.
    expect(PLAYERS.filter((name) => BBREF_IDS[name]).length).toBeGreaterThan(PLAYERS.length * 0.9)
    // One id is never given to two players.
    expect(new Set(Object.values(BBREF_IDS)).size).toBe(Object.keys(BBREF_IDS).length)
  })
})

describe('on the card (SM-32)', () => {
  const bios = withBbref(withStints(BIOS, STINTS), BBREF_IDS)
  const moves = (bio: Bio, name: string) => bioDetails(bio, 2027, '2026-12-18', name)

  it('comes right under the last team on the TEAMS line', () => {
    const details = moves(bios['Stephen Curry']!, 'Stephen Curry')
    const at = details.findIndex((d) => d.kind === 'moves')
    expect(details[at - 1]!.kind).toBe('stint')
    expect(details[at]).toMatchObject({ label: '', href: page('curryst01'), linkText: MOVES_TEXT })
  })

  it('without a TEAMS line, it comes right under DRAFT', () => {
    const { stints: _, ...rookie } = bios['Fred VanVleet']!
    const details = moves(rookie, 'Fred VanVleet')
    const at = details.findIndex((d) => d.kind === 'moves')
    expect(details[at - 1]!.label).toBe('Draft')
    expect(details[at]!.href).toBe(page('vanvlfr01'))
  })

  it('a player with no id gets the search', () => {
    const { bbref: _, ...bio } = bios['Stephen Curry']!
    expect(moves(bio, 'Stephen Curry').find((d) => d.kind === 'moves')!.href).toContain('/search/search.fcgi?search=Stephen+Curry')
  })
})
