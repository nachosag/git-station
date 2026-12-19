import ts from 'typescript'

const root = process.cwd()
const configPath = ts.findConfigFile(
  root,
  (path) => ts.sys.fileExists(path),
  'tsconfig.json',
)

if (configPath === undefined) {
  console.error('no se encontró tsconfig.json')
  process.exit(1)
}

const configFile = ts.readConfigFile(configPath, (path) =>
  ts.sys.readFile(path),
)
const parsed = ts.parseJsonConfigFileContent(configFile.config, ts.sys, root)

const host: ts.LanguageServiceHost = {
  getScriptFileNames: () => parsed.fileNames,
  getScriptVersion: () => '1',
  getScriptSnapshot: (fileName) => {
    const text = ts.sys.readFile(fileName)

    return text === undefined ? undefined : ts.ScriptSnapshot.fromString(text)
  },
  getCurrentDirectory: () => root,
  getCompilationSettings: () => parsed.options,
  getDefaultLibFileName: (options) => ts.getDefaultLibFilePath(options),
  fileExists: (fileName) => ts.sys.fileExists(fileName),
  readFile: (fileName) => ts.sys.readFile(fileName),
  readDirectory: (path, extensions, exclude, include, depth) =>
    ts.sys.readDirectory?.(path, extensions, exclude, include, depth) ?? [],
  directoryExists: (directoryName) =>
    ts.sys.directoryExists?.(directoryName) ?? false,
  getDirectories: (directoryName) =>
    ts.sys.getDirectories?.(directoryName) ?? [],
}

const service = ts.createLanguageService(host)
const program = service.getProgram()

if (program === undefined) {
  console.error('no se pudo cargar el programa de TypeScript')
  process.exit(1)
}

let count = 0

for (const file of parsed.fileNames) {
  const source = program.getSourceFile(file)
  if (source === undefined) continue

  for (const diagnostic of service.getSuggestionDiagnostics(file)) {
    const { line, character } = source.getLineAndCharacterOfPosition(
      diagnostic.start,
    )
    const message = ts.flattenDiagnosticMessageText(diagnostic.messageText, ' ')

    console.log(
      `${file}:${line + 1}:${character + 1} hint ts(${diagnostic.code}): ${message}`,
    )
    count += 1
  }
}

if (count > 0) {
  console.log(`\n${count} hint(s) de TypeScript`)
  process.exit(1)
}

console.log('✓ No type hints')
