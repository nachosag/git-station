import { homedir } from 'os'
import { join } from 'path'

type ConfigLike = {
  roots: string[]
  ignore: string[]
}

export class Config {
  private roots!: string[]
  private ignore!: string[]

  constructor() {
    this.loadDefaultConfig()
  }

  private loadDefaultConfig(): void {
    this.roots = [homedir()]
    this.ignore = [
      'node_modules',
      'vendor',
      'dist',
      'build',
      '.cache',
      '__pycache__',
      '.venv',
    ]
  }

  async loadConfig(): Promise<ConfigLike> {
    const externalConfig = Bun.env['GIT_STATION_CONFIG']
    const defaultPath = join(homedir(), '.config', 'git-station', 'config.json')
    const path = externalConfig ? externalConfig : defaultPath

    const file = Bun.file(path)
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
      if (ignore !== undefined) this.ignore = ignore
    }

    return { roots: this.roots, ignore: this.ignore }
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
