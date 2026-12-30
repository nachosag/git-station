import { homedir } from 'os'
import { join } from 'path'

export type ConfigLike = {
  roots: string[]
  ignore: string[]
}

export class Config {
  private roots!: string[]
  private ignore!: string[]
  private errorList: string[] = []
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

  get errors(): readonly string[] {
    return this.errorList
  }

  async loadConfig(): Promise<ConfigLike> {
    this.errorList = []
    const file = Bun.file(this.path)
    if (!(await file.exists()))
      return { roots: this.roots, ignore: this.ignore }

    let data: unknown

    try {
      data = await file.json()
    } catch (error) {
      this.errorList.push(
        `invalid config file ${this.path}: ${error instanceof Error ? error.message : String(error)}`,
      )
      this.loadDefaultConfig()
      return { roots: this.roots, ignore: this.ignore }
    }

    if (this.isValidConfig(data)) {
      const { roots, ignore } = data

      if (roots !== undefined) this.roots = roots
      if (ignore !== undefined)
        this.ignore = [...new Set([...this.ignore, ...ignore])]
    } else {
      this.errorList.push(`invalid config shape ${this.path}`)
      this.loadDefaultConfig()
    }

    return { roots: this.roots, ignore: this.ignore }
  }

  private loadDefaultConfig(): void {
    this.roots = [homedir()]
    this.ignore = [...this.defaults]
  }

  private isValidConfig(data: unknown): data is Partial<ConfigLike> {
    if (typeof data !== 'object' || data === null) return false

    const roots = 'roots' in data ? data.roots : undefined
    const ignore = 'ignore' in data ? data.ignore : undefined

    if (roots !== undefined && !this.isArrayOfStrings(roots)) return false
    if (ignore !== undefined && !this.isArrayOfStrings(ignore)) return false

    return true
  }

  private isArrayOfStrings(value: unknown): value is string[] {
    return Array.isArray(value) && value.every((v) => typeof v === 'string')
  }
}
