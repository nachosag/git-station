import { readdir } from 'fs/promises'
import { join } from 'path'

import type { ConfigLike } from './config.ts'

export class Discovery {
  private roots: string[]
  private ignore: Set<string>
  private found: Set<string>

  constructor(config: ConfigLike) {
    this.roots = config.roots
    this.ignore = new Set<string>(config.ignore)
    this.found = new Set<string>()
  }

  async discover(): Promise<string[]> {
    await Promise.all(this.roots.map((root) => this.walk(root)))
    return [...this.found].toSorted()
  }

  private async walk(path: string): Promise<void> {
    let entries

    try {
      entries = await readdir(path, { withFileTypes: true })
    } catch {
      return
    }

    if (entries.some((entry) => entry.name === '.git')) this.found.add(path)

    const promises: Promise<void>[] = []
    for (const entry of entries) {
      if (!entry.isDirectory() || this.ignore.has(entry.name)) continue

      const subdir = join(path, entry.name)
      promises.push(this.walk(subdir))
    }

    await Promise.all(promises)
  }
}
