import { describe, expect, it } from 'vitest'

import { kidsAnswer, kidsSearchUrl, markKids, parseKids } from './kids'

describe('does he have kids (SM-48)', () => {
  it('a player never marked has no answer', () => {
    expect(kidsAnswer({}, 'LeBron James')).toBeNull()
    expect(kidsAnswer({}, 'constructor')).toBeNull()
  })

  it('marks one player, changes him, and "?" forgets him; the others stay', () => {
    const one = markKids({ 'Stephen Curry': 'yes' }, 'LeBron James', 'no')
    expect(one).toEqual({ 'Stephen Curry': 'yes', 'LeBron James': 'no' })
    expect(markKids(one, 'LeBron James', 'yes')).toEqual({ 'Stephen Curry': 'yes', 'LeBron James': 'yes' })
    expect(markKids(one, 'LeBron James', null)).toEqual({ 'Stephen Curry': 'yes' })
  })

  it('reads saved answers and drops anything else', () => {
    expect(parseKids({ A: 'yes', B: 'no', C: 'maybe', D: 3 })).toEqual({ A: 'yes', B: 'no' })
    for (const broken of [undefined, null, 'yes', ['yes'], 4]) expect(parseKids(broken)).toEqual({})
  })

  it('searches Google for his whole name and "children"', () => {
    expect(kidsSearchUrl('LeBron James')).toBe('https://www.google.com/search?q=LeBron+James+children')
    expect(new URL(kidsSearchUrl("De'Aaron Fox")).searchParams.get('q')).toBe("De'Aaron Fox children")
    expect(new URL(kidsSearchUrl('Luka Dončić')).searchParams.get('q')).toBe('Luka Dončić children')
  })
})
