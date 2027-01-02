import { readFiles } from './files.ts'
import { runGit } from './git.ts'

export async function commit(repo: string, message: string): Promise<void> {
  const trimmedMessage = message.trim()

  if (trimmedMessage === '') throw new Error('empty commit message')

  const staged = (await readFiles(repo)).staged

  if (staged.length === 0) throw new Error('nothing staged to commit')

  const result = await runGit(repo, ['commit', '-m', trimmedMessage])

  if (result.exitCode !== 0)
    throw new Error(`git commit -m ${trimmedMessage} failed: ${result.stderr}`)
}
