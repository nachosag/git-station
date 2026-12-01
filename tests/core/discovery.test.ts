import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { mkdirSync } from 'fs'
import { join } from 'path'

import { Discovery } from '../../src/core/discovery.ts'
import { createTmpDir, removeTmpDir } from '../helpers/tmp.ts'

let dir: string

beforeEach(() => {
  dir = createTmpDir('discovery')
})

afterEach(() => {
  removeTmpDir(dir)
})

describe('discovery', () => {
  test('lists a root that is already a repo', async () => {
    const repo = createFakeRepo('')
    expect(
      await new Discovery({ roots: [dir], ignore: [] }).discover(),
    ).toEqual([repo])
  })

  test('lists a root that is a repo and keeps scanning its children', async () => {
    const repo = createFakeRepo('')
    const nested = createFakeRepo('nested')
    expect(
      await new Discovery({ roots: [dir], ignore: [] }).discover(),
    ).toEqual([repo, nested])
  })

  test('finds a repo nested two levels down', async () => {
    const repo = createFakeRepo('dir1', 'dir2')
    expect(
      await new Discovery({ roots: [dir], ignore: [] }).discover(),
    ).toEqual([repo])
  })

  test('skips directories whose name is in ignore', async () => {
    const app = createFakeRepo('app')
    createFakeRepo('node_modules', 'ignore-repo')
    expect(
      await new Discovery({
        roots: [dir],
        ignore: ['node_modules'],
      }).discover(),
    ).toEqual([app])
  })

  test("nested roots don't duplicate and the output is sorted", async () => {
    const a = createFakeRepo('a')
    const b = createFakeRepo('b')
    expect(
      await new Discovery({ roots: [dir, a], ignore: [] }).discover(),
    ).toEqual([a, b])
  })
})

function createFakeRepo(...relative: string[]): string {
  const path = join(dir, ...relative)
  mkdirSync(join(path, '.git'), { recursive: true })
  return path
}
