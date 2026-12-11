import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { join } from 'path'

import { readFiles } from '../../src/core/files.ts'
import { gitOk, initRepo } from '../helpers/repo.ts'
import { createTmpDir, removeTmpDir } from '../helpers/tmp.ts'

let dir: string

beforeEach(() => {
  dir = createTmpDir('files')
})

afterEach(() => {
  removeTmpDir(dir)
})

describe('readFiles', () => {
  test('a staged file falls in the staged list', async () => {
    const cwd = join(dir, 'test')
    const repo = await initRepo(cwd)
    await Bun.write(Bun.file(join(cwd, 'test.txt')), 'hello world')
    await gitOk(cwd, 'add', 'test.txt')
    expect(await readFiles(repo)).toEqual({
      staged: [{ path: 'test.txt', mark: 'A' }],
      unstaged: [],
      untracked: [],
    })
  })

  test('a modified tracked file falls in the unstaged list', async () => {
    const repo = await initRepo(join(dir, 'repo'))
    await Bun.write(join(repo, 'b.txt'), 'uno')
    await gitOk(repo, 'add', 'b.txt')
    await gitOk(repo, 'commit', '-q', '-m', 'add b')
    await Bun.write(join(repo, 'b.txt'), 'dos')

    expect(await readFiles(repo)).toEqual({
      staged: [],
      unstaged: [{ path: 'b.txt', mark: 'M' }],
      untracked: [],
    })
  })

  test('a new file not added falls in the untracked list', async () => {
    const repo = await initRepo(join(dir, 'repo'))
    await Bun.write(join(repo, 'c.txt'), 'nuevo')

    expect(await readFiles(repo)).toEqual({
      staged: [],
      unstaged: [],
      untracked: [{ path: 'c.txt', mark: '?' }],
    })
  })

  test('a file staged and then modified is in both lists', async () => {
    const repo = await initRepo(join(dir, 'repo'))
    await Bun.write(join(repo, 'd.txt'), 'uno')
    await gitOk(repo, 'add', 'd.txt')
    await gitOk(repo, 'commit', '-q', '-m', 'add d')
    await Bun.write(join(repo, 'd.txt'), 'dos')
    await gitOk(repo, 'add', 'd.txt')
    await Bun.write(join(repo, 'd.txt'), 'tres')

    expect(await readFiles(repo)).toEqual({
      staged: [{ path: 'd.txt', mark: 'M' }],
      unstaged: [{ path: 'd.txt', mark: 'M' }],
      untracked: [],
    })
  })

  test('a rename comes with both paths', async () => {
    const repo = await initRepo(join(dir, 'repo'))
    await Bun.write(join(repo, 'viejo.txt'), 'mismo contenido')
    await gitOk(repo, 'add', 'viejo.txt')
    await gitOk(repo, 'commit', '-q', '-m', 'add viejo')
    await gitOk(repo, 'mv', 'viejo.txt', 'nuevo.txt')

    expect(await readFiles(repo)).toEqual({
      staged: [{ path: 'nuevo.txt', mark: 'R', oldPath: 'viejo.txt' }],
      unstaged: [],
      untracked: [],
    })
  })

  test('a path with spaces and accents comes intact', async () => {
    const repo = await initRepo(join(dir, 'repo'))
    await Bun.write(join(repo, 'año nuevo.txt'), 'hola')
    await gitOk(repo, 'add', 'año nuevo.txt')

    expect(await readFiles(repo)).toEqual({
      staged: [{ path: 'año nuevo.txt', mark: 'A' }],
      unstaged: [],
      untracked: [],
    })
  })

  test('a clean repo returns three empty lists', async () => {
    const repo = await initRepo(join(dir, 'repo'))

    expect(await readFiles(repo)).toEqual({
      staged: [],
      unstaged: [],
      untracked: [],
    })
  })
})
