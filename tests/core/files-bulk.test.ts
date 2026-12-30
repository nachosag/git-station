import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { rmSync } from 'node:fs'
import { join } from 'path'

import {
  readFiles,
  stageAllUnstaged,
  stageAllUntracked,
  unstageAll,
} from '../../src/core/files.ts'
import { gitOk, initRepo } from '../helpers/repo.ts'
import { createTmpDir, removeTmpDir } from '../helpers/tmp.ts'

let dir: string

beforeEach(() => {
  dir = createTmpDir('files')
})

afterEach(() => {
  removeTmpDir(dir)
})

describe('stageAllUnstaged', () => {
  test('stages tracked modifications and deletions and leaves untracked alone', async () => {
    const repo = await initRepo(join(dir, 'repo'))
    await Bun.write(join(repo, 't.txt'), 'uno')
    await Bun.write(join(repo, 'borrado.txt'), 'dos')
    await gitOk(repo, 'add', 't.txt', 'borrado.txt')
    await gitOk(repo, 'commit', '-q', '-m', 'add tracked')
    await Bun.write(join(repo, 't.txt'), 'cambiado')
    rmSync(join(repo, 'borrado.txt'))
    await Bun.write(join(repo, 'nuevo.txt'), 'nuevo')

    await stageAllUnstaged(repo)

    expect(await readFiles(repo)).toEqual({
      staged: [
        { path: 'borrado.txt', mark: 'D' },
        { path: 't.txt', mark: 'M' },
      ],
      unstaged: [],
      untracked: [{ path: 'nuevo.txt', mark: '?' }],
    })
  })

  test('a clean repo is a no-op', async () => {
    const repo = await initRepo(join(dir, 'repo'))

    await stageAllUnstaged(repo)

    expect(await readFiles(repo)).toEqual({
      staged: [],
      unstaged: [],
      untracked: [],
    })
  })

  test('a git failure rejects with the command and stderr, state untouched', async () => {
    const repo = await initRepo(join(dir, 'repo'))
    await Bun.write(join(repo, 't.txt'), 'uno')
    await gitOk(repo, 'add', 't.txt')
    await gitOk(repo, 'commit', '-q', '-m', 'add t')
    await Bun.write(join(repo, 't.txt'), 'dos')
    await Bun.write(join(repo, '.git', 'index.lock'), '')

    await expect(stageAllUnstaged(repo)).rejects.toThrow(
      /git add -u failed:[\s\S]*index\.lock/u,
    )

    expect(await readFiles(repo)).toEqual({
      staged: [],
      unstaged: [{ path: 't.txt', mark: 'M' }],
      untracked: [],
    })
  })
})

describe('stageAllUntracked', () => {
  test('stages all untracked files without pulling in tracked modifications', async () => {
    const repo = await initRepo(join(dir, 'repo'))
    await Bun.write(join(repo, 't.txt'), 'uno')
    await gitOk(repo, 'add', 't.txt')
    await gitOk(repo, 'commit', '-q', '-m', 'add t')
    await Bun.write(join(repo, 't.txt'), 'dos')
    await Bun.write(join(repo, 'nuevo.txt'), 'nuevo')
    await Bun.write(join(repo, 'año nuevo.txt'), 'hola')

    await stageAllUntracked(repo)

    expect(await readFiles(repo)).toEqual({
      staged: [
        { path: 'año nuevo.txt', mark: 'A' },
        { path: 'nuevo.txt', mark: 'A' },
      ],
      unstaged: [{ path: 't.txt', mark: 'M' }],
      untracked: [],
    })
  })

  test('without untracked files it does nothing', async () => {
    const repo = await initRepo(join(dir, 'repo'))
    await Bun.write(join(repo, 't.txt'), 'uno')
    await gitOk(repo, 'add', 't.txt')
    await gitOk(repo, 'commit', '-q', '-m', 'add t')
    await Bun.write(join(repo, 't.txt'), 'dos')

    await stageAllUntracked(repo)

    expect(await readFiles(repo)).toEqual({
      staged: [],
      unstaged: [{ path: 't.txt', mark: 'M' }],
      untracked: [],
    })
  })

  test('without untracked files it logs nothing', async () => {
    const repo = await initRepo(join(dir, 'repo'))
    const spy = spyOn(console, 'error').mockImplementation((): void => {})

    try {
      await stageAllUntracked(repo)
      expect(spy).not.toHaveBeenCalled()
    } finally {
      spy.mockRestore()
    }
  })

  test('a git failure rejects with the command and stderr, state untouched', async () => {
    const repo = await initRepo(join(dir, 'repo'))
    await Bun.write(join(repo, 't.txt'), 'uno')
    await gitOk(repo, 'add', 't.txt')
    await gitOk(repo, 'commit', '-q', '-m', 'add t')
    await Bun.write(join(repo, 't.txt'), 'dos')
    await Bun.write(join(repo, 'nuevo.txt'), 'nuevo')
    await Bun.write(join(repo, '.git', 'index.lock'), '')

    await expect(stageAllUntracked(repo)).rejects.toThrow(
      /git add -- nuevo\.txt failed:[\s\S]*index\.lock/u,
    )

    expect(await readFiles(repo)).toEqual({
      staged: [],
      unstaged: [{ path: 't.txt', mark: 'M' }],
      untracked: [{ path: 'nuevo.txt', mark: '?' }],
    })
  })
})

describe('unstageAll', () => {
  test('returns everything staged back to unstaged and untracked, including a rename', async () => {
    const repo = await initRepo(join(dir, 'repo'))
    await Bun.write(join(repo, 'viejo.txt'), 'mismo contenido')
    await Bun.write(join(repo, 't.txt'), 'uno')
    await gitOk(repo, 'add', 'viejo.txt', 't.txt')
    await gitOk(repo, 'commit', '-q', '-m', 'add tracked')
    await Bun.write(join(repo, 't.txt'), 'dos')
    await gitOk(repo, 'add', 't.txt')
    await gitOk(repo, 'mv', 'viejo.txt', 'nuevo.txt')
    await Bun.write(join(repo, 'c.txt'), 'nuevo')
    await gitOk(repo, 'add', 'c.txt')

    await unstageAll(repo)

    expect(await readFiles(repo)).toEqual({
      staged: [],
      unstaged: [
        { path: 't.txt', mark: 'M' },
        { path: 'viejo.txt', mark: 'D' },
      ],
      untracked: [
        { path: 'c.txt', mark: '?' },
        { path: 'nuevo.txt', mark: '?' },
      ],
    })
  })

  test('with an empty index it is a no-op', async () => {
    const repo = await initRepo(join(dir, 'repo'))
    await Bun.write(join(repo, 't.txt'), 'uno')
    await gitOk(repo, 'add', 't.txt')
    await gitOk(repo, 'commit', '-q', '-m', 'add t')

    await unstageAll(repo)

    expect(await readFiles(repo)).toEqual({
      staged: [],
      unstaged: [],
      untracked: [],
    })
  })

  test('in a repo without commits it rejects with the command and stderr, state untouched', async () => {
    const repo = join(dir, 'repo')
    await gitOk(dir, 'init', '-q', '-b', 'main', repo)
    await Bun.write(join(repo, 'c.txt'), 'nuevo')
    await gitOk(repo, 'add', 'c.txt')

    await expect(unstageAll(repo)).rejects.toThrow(
      /git restore --staged -- \. failed:[\s\S]*HEAD/u,
    )

    expect(await readFiles(repo)).toEqual({
      staged: [{ path: 'c.txt', mark: 'A' }],
      unstaged: [],
      untracked: [],
    })
  })
})
