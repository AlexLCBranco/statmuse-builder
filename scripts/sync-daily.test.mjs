import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { afterAll, beforeAll, describe, expect, it } from 'vitest'

/**
 * SM-47: the whole daily update, with its real sync scripts, in a throwaway
 * copy of the repo's scripts and data, answered by sync-daily.fixture.mjs.
 */
const dir = mkdtempSync(join(tmpdir(), 'sync-daily-'))
const FILES = [...['players', 'bios', 'faces', 'salaries', 'stints', 'teamInfo'].map((name) => `src/domain/data/${name}.ts`), 'data/players.json']
const read = () => Object.fromEntries(FILES.map((file) => [file, readFileSync(join(dir, file), 'utf8')]))
const run = (day, ...args) => {
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(dir, 'scripts/sync-daily.mjs'), ...args], {
    encoding: 'utf8',
    env: { ...process.env, FIXTURE: day, NODE_OPTIONS: `--import=${pathToFileURL(join(dir, 'scripts/sync-daily.fixture.mjs')).href}` },
  })
  return { status, said: stdout + stderr }
}

beforeAll(() => {
  const repo = fileURLToPath(new URL('..', import.meta.url))
  for (const folder of ['scripts', 'src/domain']) cpSync(join(repo, folder), join(dir, folder), { recursive: true })
  mkdirSync(join(dir, 'data'))
  writeFileSync(join(dir, 'data/players.json'), '')
  writeFileSync(join(dir, 'package.json'), '{"type":"module"}')
  // The made-up league takes the place of the real one: far too big a change, so by hand.
  const first = run('normal', '--accept')
  expect(first.said).toContain('New data saved.')
  // It was synced some days ago.
  for (const [file, text] of Object.entries(read())) writeFileSync(join(dir, file), text.replace(/(synced |_SYNCED = '|"updated": ")\d{4}-\d{2}-\d{2}/g, '$12026-12-01'))
}, 60_000)
afterAll(() => rmSync(dir, { recursive: true, force: true }))

describe('the daily update', { timeout: 60_000 }, () => {
  it('nothing changed: not one file is touched, not even its date', () => {
    const before = read()
    const { status, said } = run('normal')
    expect(said).toContain('Nothing changed since the last update')
    expect(status).toBe(0)
    expect(read()).toEqual(before)
    expect(before['src/domain/data/bios.ts']).toContain("BIOS_SYNCED = '2026-12-01'")
  })

  it('a half-empty answer: fails, says why, and keeps the old files', () => {
    const before = read()
    const { status, said } = run('half')
    expect(status).toBe(1)
    expect(said).toContain('::error::30 players are gone (the limit is 10)')
    expect(read()).toEqual(before)
  })

  it('a sync that fails halfway: fails and keeps the old files', () => {
    const before = read()
    const { status, said } = run('down')
    expect(status).toBe(1)
    expect(said).toContain('::error::sync-bios.mjs failed')
    expect(read()).toEqual(before)
  })

  it('a trade: he shows his new team in the app and in data/players.json, with the new date', () => {
    const { status, said } = run('trade')
    expect(status).toBe(0)
    expect(said).toContain('New team (1): First Playerba: ATL -> BOS')
    // NBA.com's list did not answer: a warning, not a failure.
    expect(said).toContain("::warning::NBA.com's list of moves did not answer")
    const files = read()
    expect(files['src/domain/data/bios.ts']).not.toContain("'2026-12-01'")
    const him = JSON.parse(files['data/players.json']).players.find((p) => p.name === 'First Playerba')
    expect(him.team).toBe('BOS')
  })
})
