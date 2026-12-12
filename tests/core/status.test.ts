import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { writeFileSync } from 'fs'
import { join } from 'path'

import { readStatus } from '../../src/core/status.ts'
import {
  commit,
  createPushedRepo,
  gitOk,
  initRepo,
  pushFromAnotherClone,
} from '../helpers/repo.ts'
import { createTmpDir, removeTmpDir } from '../helpers/tmp.ts'

let dir: string

beforeEach(() => {
  dir = createTmpDir('status')
})

afterEach(() => {
  removeTmpDir(dir)
})

describe('readStatus', () => {
  test('clean repo with upstream: branch, not dirty, 0/0', async () => {
    const { repo } = await createPushedRepo(dir)

    expect(await readStatus(repo)).toEqual({
      branch: 'main',
      dirty: false,
      ahead: 0,
      behind: 0,
      upstream: 'origin/main',
    })
  })

  test('untracked file makes it dirty', async () => {
    const { repo } = await createPushedRepo(dir)
    writeFileSync(join(repo, 'suelto.txt'), 'hola')

    expect(await readStatus(repo)).toMatchObject({ dirty: true })
  })

  test('two local commits and one remote commit: ahead 2, behind 1', async () => {
    const { repo, remote } = await createPushedRepo(dir)
    await commit(repo, 'local 1')
    await commit(repo, 'local 2')
    await pushFromAnotherClone(dir, remote)
    await gitOk(repo, 'fetch', '-q')

    expect(await readStatus(repo)).toMatchObject({ ahead: 2, behind: 1 })
  })

  test('detached HEAD: branch and ahead/behind are null', async () => {
    const { repo } = await createPushedRepo(dir)
    await gitOk(repo, 'checkout', '-q', '--detach', 'HEAD')

    expect(await readStatus(repo)).toEqual({
      branch: null,
      dirty: false,
      ahead: null,
      behind: null,
      upstream: null,
    })
  })

  test('repo without upstream: null ahead/behind', async () => {
    const repo = await initRepo(join(dir, 'solo'))

    expect(await readStatus(repo)).toMatchObject({
      branch: 'main',
      ahead: null,
      behind: null,
    })
  })
})
