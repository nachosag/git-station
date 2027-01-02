import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { join } from 'path'

import { commit } from '../../src/core/commit.ts'
import { readFiles } from '../../src/core/files.ts'
import { gitOk, initRepo } from '../helpers/repo.ts'
import { createTmpDir, removeTmpDir } from '../helpers/tmp.ts'

let dir: string

beforeEach(() => {
  dir = createTmpDir('commit')
})

afterEach(() => {
  removeTmpDir(dir)
})

async function newRepo(): Promise<string> {
  const repo = await initRepo(join(dir, 'repo'))
  await gitOk(repo, 'config', 'user.name', 'git-station')
  await gitOk(repo, 'config', 'user.email', 'test@git-station.local')
  await gitOk(repo, 'config', 'commit.gpgsign', 'false')
  return repo
}

async function repoWithStagedFile(): Promise<string> {
  const repo = await newRepo()
  await Bun.write(join(repo, 'a.txt'), 'a')
  await gitOk(repo, 'add', 'a.txt')
  return repo
}

describe('commit', () => {
  test('commits only the staged changes and keeps the unstaged ones', async () => {
    const repo = await newRepo()
    await Bun.write(join(repo, 'b.txt'), 'uno')
    await gitOk(repo, 'add', 'b.txt')
    await gitOk(repo, 'commit', '-q', '-m', 'add b')
    await Bun.write(join(repo, 'b.txt'), 'dos')
    await Bun.write(join(repo, 'a.txt'), 'a')
    await gitOk(repo, 'add', 'a.txt')

    await commit(repo, 'arreglo del parser')

    expect(await readFiles(repo)).toEqual({
      staged: [],
      unstaged: [{ path: 'b.txt', mark: 'M' }],
      untracked: [],
    })
    expect(await gitOk(repo, 'log', '-1', '--format=%s')).toBe(
      'arreglo del parser',
    )
    expect(
      await gitOk(repo, 'show', '--name-only', '--format=', 'HEAD'),
    ).toContain('a.txt')
  })

  test('keeps accents in the message and in the staged path', async () => {
    const repo = await newRepo()
    await Bun.write(join(repo, 'notas del año.txt'), 'x')
    await gitOk(repo, 'add', 'notas del año.txt')

    await commit(repo, 'año nuevo')

    expect(await gitOk(repo, 'log', '-1', '--format=%B')).toContain('año nuevo')
  })

  test('uses the identity configured in the repo', async () => {
    const repo = await repoWithStagedFile()

    await commit(repo, 'x')

    expect(await gitOk(repo, 'log', '-1', '--format=%an <%ae>')).toBe(
      'git-station <test@git-station.local>',
    )
  })

  test('rejects an empty or blank message without touching the repo', async () => {
    const repo = await repoWithStagedFile()
    const head = await gitOk(repo, 'rev-parse', 'HEAD')

    await expect(commit(repo, '')).rejects.toThrow('empty commit message')
    await expect(commit(repo, '   ')).rejects.toThrow('empty commit message')

    expect(await gitOk(repo, 'rev-parse', 'HEAD')).toBe(head)
    expect((await readFiles(repo)).staged).toEqual([
      { path: 'a.txt', mark: 'A' },
    ])
  })

  test('rejects when nothing is staged even if the tree is dirty', async () => {
    const repo = await newRepo()
    await Bun.write(join(repo, 'b.txt'), 'uno')
    await gitOk(repo, 'add', 'b.txt')
    await gitOk(repo, 'commit', '-q', '-m', 'add b')
    await Bun.write(join(repo, 'b.txt'), 'dos')
    const head = await gitOk(repo, 'rev-parse', 'HEAD')

    await expect(commit(repo, 'msg')).rejects.toThrow(
      'nothing staged to commit',
    )

    expect(await gitOk(repo, 'rev-parse', 'HEAD')).toBe(head)
    expect(await readFiles(repo)).toEqual({
      staged: [],
      unstaged: [{ path: 'b.txt', mark: 'M' }],
      untracked: [],
    })
  })

  test('trims the message before handing it to git', async () => {
    const repo = await repoWithStagedFile()

    await commit(repo, '  arreglo  ')

    expect(await gitOk(repo, 'log', '-1', '--format=%s')).toBe('arreglo')
  })

  test('checks the message before the staged changes', async () => {
    const repo = await newRepo()

    await expect(commit(repo, '   ')).rejects.toThrow('empty commit message')
  })

  test('surfaces the git failure with the command and its stderr', async () => {
    const repo = await repoWithStagedFile()
    const head = await gitOk(repo, 'rev-parse', 'HEAD')
    await Bun.write(join(repo, '.git', 'index.lock'), '')

    await expect(commit(repo, 'fallo')).rejects.toThrow(
      /git commit -m fallo failed:[\s\S]*index\.lock/u,
    )

    expect(await gitOk(repo, 'rev-parse', 'HEAD')).toBe(head)
    expect((await readFiles(repo)).staged).toEqual([
      { path: 'a.txt', mark: 'A' },
    ])
  })

  test('keeps a multiline message', async () => {
    const repo = await repoWithStagedFile()

    await commit(repo, 'linea1\nlinea2')

    const body = await gitOk(repo, 'log', '-1', '--format=%B')
    expect(body).toContain('linea1')
    expect(body).toContain('linea2')
  })
})
