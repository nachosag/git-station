import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { mkdtempSync, rmSync, writeFileSync } from 'fs'
import { homedir, tmpdir } from 'os'
import { join } from 'path'

import { Config } from '../src/config'

const KEY = 'GIT_STATION_CONFIG'
const DEFAULT_IGNORE = [
  'node_modules',
  'vendor',
  'dist',
  'build',
  '.cache',
  '__pycache__',
  '.venv',
]

let dir: string
let previous: string | undefined

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'git-station-config-'))
  previous = Bun.env[KEY]
})

afterEach(() => {
  if (previous === undefined) delete Bun.env[KEY]
  else Bun.env[KEY] = previous
  rmSync(dir, { recursive: true, force: true })
})

function fixture(name: string, data: unknown): string {
  const path = join(dir, name)
  writeFileSync(path, JSON.stringify(data))
  return path
}

describe('config', () => {
  test('returns defaults when the config file is missing', async () => {
    Bun.env[KEY] = join(dir, 'missing.json')

    expect(await new Config().loadConfig()).toEqual({
      roots: [homedir()],
      ignore: DEFAULT_IGNORE,
    })
  })

  test('overrides one key and keeps the others and their defaults', async () => {
    Bun.env[KEY] = fixture('partial.json', { roots: ['/tmp/proyecto'] })

    const config = await new Config().loadConfig()
    expect(config.roots).toEqual(['/tmp/proyecto'])
    expect(config.ignore).toEqual(DEFAULT_IGNORE)
  })

  test('GIT_STATION_CONFIG selects which file is read', async () => {
    const a = fixture('a.json', { roots: ['/a'] })
    const b = fixture('b.json', { roots: ['/b'] })

    Bun.env[KEY] = a
    expect((await new Config().loadConfig()).roots).toEqual(['/a'])

    Bun.env[KEY] = b
    expect((await new Config().loadConfig()).roots).toEqual(['/b'])
  })
})
