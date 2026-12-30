import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { writeFileSync } from 'fs'
import { homedir } from 'os'
import { join } from 'path'

import { Config } from '../../src/core/config.ts'
import { createTmpDir, removeTmpDir } from '../helpers/tmp.ts'

const DEFAULT_IGNORE = [
  'node_modules',
  'vendor',
  'dist',
  'build',
  '.cache',
  '__pycache__',
  '.venv',
  '.git',
]

let dir: string

beforeEach(() => {
  dir = createTmpDir('config')
})

afterEach(() => {
  removeTmpDir(dir)
})

function fixture(name: string, data: unknown): string {
  const path = join(dir, name)
  writeFileSync(path, JSON.stringify(data))
  return path
}

describe('config', () => {
  test('returns defaults when the config file is missing', async () => {
    expect(await new Config(join(dir, 'missing.json')).loadConfig()).toEqual({
      roots: [homedir()],
      ignore: DEFAULT_IGNORE,
    })
  })

  test('overrides one key and keeps the others and their defaults', async () => {
    const path = fixture('partial.json', { roots: ['/tmp/proyecto'] })

    const config = await new Config(path).loadConfig()
    expect(config.roots).toEqual(['/tmp/proyecto'])
    expect(config.ignore).toEqual(DEFAULT_IGNORE)
  })

  test('unions the user ignore with the defaults, deduplicated and defaults first', async () => {
    const path = fixture('ignore.json', { ignore: ['vendor', 'mis-docs'] })

    const config = await new Config(path).loadConfig()
    expect(config.ignore).toEqual([...DEFAULT_IGNORE, 'mis-docs'])
    expect(config.roots).toEqual([homedir()])
  })

  test('reads the file given to the constructor', async () => {
    const a = fixture('a.json', { roots: ['/a'] })
    const b = fixture('b.json', { roots: ['/b'] })

    expect((await new Config(a).loadConfig()).roots).toEqual(['/a'])
    expect((await new Config(b).loadConfig()).roots).toEqual(['/b'])
  })

  test('invalid JSON falls back to defaults and records the parse error', async () => {
    const path = join(dir, 'broken.json')
    writeFileSync(path, '{')

    const config = new Config(path)
    expect(await config.loadConfig()).toEqual({
      roots: [homedir()],
      ignore: DEFAULT_IGNORE,
    })
    expect(config.errors).toHaveLength(1)
    expect(config.errors[0]?.startsWith(`invalid config file ${path}: `)).toBe(
      true,
    )
    expect(config.errors[0]?.length).toBeGreaterThan(
      `invalid config file ${path}: `.length,
    )
  })

  test('an invalid config shape falls back to defaults and records the error', async () => {
    const path = fixture('shape.json', { roots: 'no' })

    const config = new Config(path)
    expect(await config.loadConfig()).toEqual({
      roots: [homedir()],
      ignore: DEFAULT_IGNORE,
    })
    expect(config.errors).toEqual([`invalid config shape ${path}`])
  })

  test('missing and valid config files record no errors', async () => {
    const missing = new Config(join(dir, 'missing.json'))
    await missing.loadConfig()
    expect(missing.errors).toEqual([])

    const valid = new Config(fixture('ok.json', { roots: ['/tmp'] }))
    await valid.loadConfig()
    expect(valid.errors).toEqual([])
  })

  test('errors reset on each loadConfig call', async () => {
    const path = join(dir, 'reset.json')
    writeFileSync(path, '{')
    const config = new Config(path)
    await config.loadConfig()
    expect(config.errors).toHaveLength(1)

    writeFileSync(path, JSON.stringify({ roots: ['/tmp'] }))
    expect((await config.loadConfig()).roots).toEqual(['/tmp'])
    expect(config.errors).toEqual([])
  })
})
