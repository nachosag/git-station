import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { rmSync } from 'node:fs'
import { join } from 'path'

import { discardFile, readFiles } from '../../src/core/files.ts'
import { gitOk, initRepo } from '../helpers/repo.ts'
import { createTmpDir, removeTmpDir } from '../helpers/tmp.ts'

let dir: string

beforeEach(() => {
  dir = createTmpDir('files-discard')
})

afterEach(() => {
  removeTmpDir(dir)
})

describe('discardFile', () => {
  test('restores an unstaged modification to the index content', async () => {
    const repo = await initRepo(join(dir, 'repo'))
    await Bun.write(join(repo, 'b.txt'), 'uno')
    await gitOk(repo, 'add', 'b.txt')
    await gitOk(repo, 'commit', '-q', '-m', 'add b')
    await Bun.write(join(repo, 'b.txt'), 'dos')

    await discardFile(repo, 'b.txt')

    expect(await readFiles(repo)).toEqual({
      staged: [],
      unstaged: [],
      untracked: [],
    })
    expect(await Bun.file(join(repo, 'b.txt')).text()).toBe('uno')
  })

  test('brings back a tracked file deleted from the working tree', async () => {
    const repo = await initRepo(join(dir, 'repo'))
    await Bun.write(join(repo, 'b.txt'), 'uno')
    await gitOk(repo, 'add', 'b.txt')
    await gitOk(repo, 'commit', '-q', '-m', 'add b')
    rmSync(join(repo, 'b.txt'))

    await discardFile(repo, 'b.txt')

    expect(await readFiles(repo)).toEqual({
      staged: [],
      unstaged: [],
      untracked: [],
    })
    expect(await Bun.file(join(repo, 'b.txt')).text()).toBe('uno')
  })

  test('keeps the staged change and drops only the unstaged one', async () => {
    const repo = await initRepo(join(dir, 'repo'))
    await Bun.write(join(repo, 'b.txt'), 'uno')
    await gitOk(repo, 'add', 'b.txt')
    await gitOk(repo, 'commit', '-q', '-m', 'add b')
    await Bun.write(join(repo, 'b.txt'), 'dos')
    await gitOk(repo, 'add', 'b.txt')
    await Bun.write(join(repo, 'b.txt'), 'tres')

    await discardFile(repo, 'b.txt')

    expect(await readFiles(repo)).toEqual({
      staged: [{ path: 'b.txt', mark: 'M' }],
      unstaged: [],
      untracked: [],
    })
    expect(await Bun.file(join(repo, 'b.txt')).text()).toBe('dos')
  })

  test('discards a path with spaces and accents intact', async () => {
    const repo = await initRepo(join(dir, 'repo'))
    await Bun.write(join(repo, 'año nuevo.txt'), 'hola')
    await gitOk(repo, 'add', 'año nuevo.txt')
    await gitOk(repo, 'commit', '-q', '-m', 'add año')
    await Bun.write(join(repo, 'año nuevo.txt'), 'chau')

    await discardFile(repo, 'año nuevo.txt')

    expect(await readFiles(repo)).toEqual({
      staged: [],
      unstaged: [],
      untracked: [],
    })
    expect(await Bun.file(join(repo, 'año nuevo.txt')).text()).toBe('hola')
  })

  test('a staged-only file is a silent no-op', async () => {
    const repo = await initRepo(join(dir, 'repo'))
    await Bun.write(join(repo, 'c.txt'), 'nuevo')
    await gitOk(repo, 'add', 'c.txt')

    await discardFile(repo, 'c.txt')

    expect(await readFiles(repo)).toEqual({
      staged: [{ path: 'c.txt', mark: 'A' }],
      unstaged: [],
      untracked: [],
    })
    expect(await Bun.file(join(repo, 'c.txt')).text()).toBe('nuevo')
  })

  test('an untracked file rejects with the command and stderr and is not deleted', async () => {
    const repo = await initRepo(join(dir, 'repo'))
    await Bun.write(join(repo, 'c.txt'), 'nuevo')

    await expect(discardFile(repo, 'c.txt')).rejects.toThrow(
      /git restore -- c\.txt failed:\s*\S/u,
    )

    expect(await readFiles(repo)).toEqual({
      staged: [],
      unstaged: [],
      untracked: [{ path: 'c.txt', mark: '?' }],
    })
    expect(await Bun.file(join(repo, 'c.txt')).text()).toBe('nuevo')
  })

  test('a git failure rejects with the command and stderr, state untouched', async () => {
    const repo = await initRepo(join(dir, 'repo'))
    await Bun.write(join(repo, 'b.txt'), 'uno')
    await gitOk(repo, 'add', 'b.txt')
    await gitOk(repo, 'commit', '-q', '-m', 'add b')
    await Bun.write(join(repo, 'b.txt'), 'dos')
    await Bun.write(join(repo, '.git', 'index.lock'), '')

    await expect(discardFile(repo, 'b.txt')).rejects.toThrow(
      /git restore -- b\.txt failed:[\s\S]*index\.lock/u,
    )

    expect(await readFiles(repo)).toEqual({
      staged: [],
      unstaged: [{ path: 'b.txt', mark: 'M' }],
      untracked: [],
    })
  })
})
