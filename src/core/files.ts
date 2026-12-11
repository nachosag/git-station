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
    throw new Error(`git ${args.join(' ')} falló: ${result.stderr}`)
  }

  return result.stdout
}

function take(fields: string[]): string {
  const field = fields.shift()

  if (field === undefined) {
    throw new Error('salida de git malformada')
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
