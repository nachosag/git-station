import { runGit } from './git.ts'

export type RepoStatus = {
  branch: string | null
  dirty: boolean
  ahead: number | null
  behind: number | null
}

export async function readStatus(repo: string): Promise<RepoStatus> {
  const [branch, status, counts] = await Promise.all([
    runGit(repo, ['branch', '--show-current']),
    runGit(repo, ['status', '--porcelain']),
    runGit(repo, ['rev-list', '--left-right', '--count', '@{upstream}...HEAD']),
  ])

  let ahead: number | null = null
  let behind: number | null = null

  if (counts.exitCode === 0) {
    const [behindRaw, aheadRaw] = counts.stdout.trim().split('\t')
    if (behindRaw !== undefined && aheadRaw !== undefined) {
      behind = Number(behindRaw)
      ahead = Number(aheadRaw)
    }
  }

  const name = branch.stdout.trim()

  return {
    branch: name === '' ? null : name,
    dirty: status.stdout.trim() !== '',
    ahead,
    behind,
  }
}
