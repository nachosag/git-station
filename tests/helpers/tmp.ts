import { mkdtempSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'

export function createTmpDir(prefix: string): string {
  return mkdtempSync(join(tmpdir(), `git-station-${prefix}-`))
}

export function removeTmpDir(path: string): void {
  rmSync(path, { recursive: true, force: true })
}
