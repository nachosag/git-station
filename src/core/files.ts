import { runGit } from './git.ts'

export type FileEntry = {
  path: string
  mark: string
  oldPath?: string
}

export type RepoFiles = {
  staged: FileEntry[]
  unstaged: FileEntry[]
  untracked: FileEntry[]
}

async function gitOutput(repo: string, args: string[]): Promise<string> {
  const result = await runGit(repo, args)

  if (result.exitCode !== 0) {
    throw new Error(`git ${args.join(' ')} failed: ${result.stderr}`)
  }

  return result.stdout
}

function take(fields: string[]): string {
  const field = fields.shift()

  if (field === undefined) {
    throw new Error('malformed git output')
  }

  return field
}

function parseNameStatus(raw: string): FileEntry[] {
  const fields = raw.split('\0').filter((field) => field !== '')
  const entries: FileEntry[] = []

  while (fields.length > 0) {
    const mark = take(fields).charAt(0)

    if (mark === 'R' || mark === 'C') {
      const oldPath = take(fields)
      entries.push({ path: take(fields), mark, oldPath })
    } else {
      entries.push({ path: take(fields), mark })
    }
  }

  return entries
}

export async function stageFile(repo: string, path: string): Promise<void> {
  await gitOutput(repo, ['add', '--', path])
}

export async function unstageFile(
  repo: string,
  path: string,
  oldPath?: string,
): Promise<void> {
  const paths = oldPath === undefined ? [path] : [oldPath, path]

  await gitOutput(repo, ['restore', '--staged', '--', ...paths])
}

export async function readFiles(repo: string): Promise<RepoFiles> {
  const [staged, unstaged, untracked] = await Promise.all([
    gitOutput(repo, ['diff', '--cached', '-z', '--name-status']),
    gitOutput(repo, ['diff', '-z', '--name-status']),
    gitOutput(repo, ['ls-files', '--others', '--exclude-standard', '-z']),
  ])

  return {
    staged: parseNameStatus(staged),
    unstaged: parseNameStatus(unstaged),
    untracked: untracked
      .split('\0')
      .filter((path) => path !== '')
      .map((path) => ({ path, mark: '?' })),
  }
}

export async function stageAllUnstaged(repo: string): Promise<void> {
  const result = await runGit(repo, ['add', '-u'])

  if (result.exitCode !== 0) {
    throw new Error(`git add -u failed: ${result.stderr}`)
  }
}

export async function stageAllUntracked(repo: string): Promise<void> {
  const paths = (await readFiles(repo)).untracked.map((p) => p.path)

  if (paths.length === 0) return

  const result = await runGit(repo, ['add', '--', ...paths])

  if (result.exitCode !== 0) {
    throw new Error(`git add -- ${paths.join(' ')} failed: ${result.stderr}`)
  }
}

export async function unstageAll(repo: string): Promise<void> {
  const result = await runGit(repo, ['restore', '--staged', '--', '.'])

  if (result.exitCode !== 0) {
    throw new Error(`git restore --staged -- . failed: ${result.stderr}`)
  }
}

export async function discardFile(repo: string, path: string): Promise<void> {
  const result = await runGit(repo, ['restore', '--', path])

  if (result.exitCode !== 0)
    throw new Error(`git restore -- ${path} failed: ${result.stderr}`)
}
