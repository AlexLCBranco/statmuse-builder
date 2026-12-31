/**
 * SM-48: does he have kids? No free feed says it, so the owner marks it by
 * hand in the player's box, once per player. Nothing is fetched and nothing
 * is guessed: a player never marked shows "?".
 */

export type KidsAnswer = 'yes' | 'no'

/** The marked players, by the roster's spelling of the name. Missing: "?". */
export type Kids = Readonly<Record<string, KidsAnswer>>

/** The three choices, in order; null is "?", not known. */
export const KIDS_CHOICES: readonly { answer: KidsAnswer | null; text: string; title: string }[] = [
  { answer: 'yes', text: 'yes', title: 'He has kids' },
  { answer: 'no', text: 'no', title: 'He has no kids' },
  { answer: null, text: '?', title: 'Not known yet' },
]

/** The saved answers, checked: anything that is not a "yes" or a "no" is dropped. */
export function parseKids(saved: unknown): Kids {
  if (typeof saved !== 'object' || saved === null || Array.isArray(saved)) return {}
  return Object.fromEntries(Object.entries(saved).filter((entry): entry is [string, KidsAnswer] => entry[1] === 'yes' || entry[1] === 'no'))
}

/** His answer, or null when he was never marked. */
export function kidsAnswer(kids: Kids, name: string): KidsAnswer | null {
  return Object.hasOwn(kids, name) ? kids[name]! : null
}

/** The answers with his changed; "?" (null) forgets him. */
export function markKids(kids: Kids, name: string, answer: KidsAnswer | null): Kids {
  const others = Object.entries(kids).filter(([player]) => player !== name)
  return Object.fromEntries(answer ? [...others, [name, answer]] : others)
}

/** A Google search for "<his full name> children". */
export function kidsSearchUrl(name: string): string {
  return `https://www.google.com/search?${new URLSearchParams({ q: `${name} children` })}`
}
