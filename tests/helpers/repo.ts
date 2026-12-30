import { dirname, join } from 'path'

import { runGit } from '../../src/core/git.ts'

const IDENTITY = [
  '-c',
  'user.email=test@git-station.local',
  '-c',
  'user.name=git-station',
  '-c',
  'commit.gpgsign=false',
]

export async function gitOk(cwd: string, ...args: string[]): Promise<string> {
  const result = await runGit(cwd, [...IDENTITY, ...args])

  if (result.exitCode !== 0) {
    throw new Error(`git ${args.join(' ')} failed: ${result.stderr}`)
  }

  return result.stdout.trim()
}

export async function commit(repo: string, message: string): Promise<void> {
  await gitOk(repo, 'commit', '-q', '--allow-empty', '-m', message)
}

export async function initRepo(path: string): Promise<string> {
  await gitOk(dirname(path), 'init', '-q', '-b', 'main', path)
  await commit(path, 'init')
  return path
}

export async function createPushedRepo(
  root: string,
): Promise<{ repo: string; remote: string }> {
  const remote = join(root, 'remote.git')
  await gitOk(root, 'init', '-q', '--bare', '-b', 'main', remote)

  const repo = join(root, 'work')
  await gitOk(root, 'clone', '-q', remote, repo)
  await commit(repo, 'c1')
  await gitOk(repo, 'push', '-q', '-u', 'origin', 'main')

  return { repo, remote }
}

export async function pushFromAnotherClone(
  root: string,
  remote: string,
): Promise<void> {
  const other = join(root, 'other')
  await gitOk(root, 'clone', '-q', remote, other)
  await commit(other, 'remoto')
  await gitOk(other, 'push', '-q', 'origin', 'main')
}
