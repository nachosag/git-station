import { homedir } from 'os'
import { join } from 'path'

export type ConfigLike = {
  roots: string[]
  ignore: string[]
}

export class Config {
  private roots!: string[]
  private ignore!: string[]
  private readonly path: string
  private defaults = [
    'node_modules',
    'vendor',
    'dist',
    'build',
    '.cache',
    '__pycache__',
    '.venv',
    '.git',
  ]

  constructor(
    path: string = join(homedir(), '.config', 'git-station', 'config.json'),
  ) {
    this.path = path
    this.loadDefaultConfig()
  }

  async loadConfig(): Promise<ConfigLike> {
    const file = Bun.file(this.path)
    if (!(await file.exists()))
      return { roots: this.roots, ignore: this.ignore }

    let data: unknown

    try {
      data = await file.json()
    } catch {
      this.loadDefaultConfig()
      return { roots: this.roots, ignore: this.ignore }
    }

    if (this.isInvalidConfig(data)) {
      this.loadDefaultConfig()
    } else {
      const { roots, ignore } = data as Partial<ConfigLike>

      if (roots !== undefined) this.roots = roots
      if (ignore !== undefined)
        this.ignore = [...new Set([...this.ignore, ...ignore])]
    }

    return { roots: this.roots, ignore: this.ignore }
  }

  private loadDefaultConfig(): void {
    this.roots = [homedir()]
    this.ignore = [...this.defaults]
  }

  private isInvalidConfig(data: unknown): boolean {
    if (typeof data !== 'object' || data === null) return true

    const { roots, ignore } = data as Partial<ConfigLike>

    if (roots !== undefined && !this.isArrayOfStrings(roots)) return true
    if (ignore !== undefined && !this.isArrayOfStrings(ignore)) return true

    return false
  }

  private isArrayOfStrings(value: unknown): boolean {
    return Array.isArray(value) && value.every((v) => typeof v === 'string')
  }
}
