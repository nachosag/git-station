// Binario AOT (bun compile) con trim agresivo.
//
// `--trim` solo saca lo que el compilador puede probar que sobra. @opentui/core
// accede a `globalThis[símbolo]` y usa bun:ffi, así que Bun asume que la app
// puede tocar cualquier API y conserva casi todo. `trim.remove` las saca a mano:
// el binario pasa de ~110 MB a ~77 MB.
//
// Se quedan `spawn` (src/core/git.ts corre git), `ffi` y `native-code` (el
// backend nativo de @opentui/core), `intl` + `intl-segmenter` (los usa
// @opentui/core) y `serialize`. Si la app tira `ERR_FEATURE_REMOVED`, el nombre
// de la feature que falta sale en el error: sácalo de esta lista y listo.
//
// `functionSource: false` (equivale a --no-compile-function-source) y
// `locales: ['en', 'es']` (equivale a --trim-locales) son el resto del recorte.

const outfile = 'dist/git-station'

const remove: Bun.Build.TrimFeature[] = [
  'cli',
  'lint',
  'fmt',
  'check',
  'install',
  'aot',
  'repl',
  'create',
  'upgrade',
  'run',
  'test',
  'bundler',
  'macros',
  'sqlite',
  'sql',
  'redis',
  's3',
  'markdown',
  'yaml',
  'toml',
  'json5',
  'jsonc',
  'jsonl',
  'xml',
  'semver',
  'diff',
  'image',
  'archive',
  'html-rewriter',
  'shell',
  'webview',
  'http2',
  'http3',
  'dns',
  'udp',
  'terminal',
  'cron',
  'secrets',
  'fs-router',
  'plugin',
  'module-graph',
  'shadow-realm',
  'node-vm',
  'mmap',
  'alloc-unsafe',
  'password',
  'bundled-root-certs',
  'brotli',
  'webassembly',
  'inspector',
  'profiler',
  'temporal',
  'source-maps',
  'color',
  'cookie',
  'csrf',
  'dialogs',
  'process-report',
  'open-in-editor',
  'reload',
  'interpreter',
  'execve',
  'process-kill',
  'ipc',
  'fetch',
  'serve',
  'bun-info',
  'sockets',
  'websocket',
  'native-addons',
  'node-crypto',
  'web-crypto',
  'hash',
  'crypto-hasher',
  'glob',
  'url-pattern',
  'worker',
]

const result = await Bun.build({
  entrypoints: ['src/index.tsx'],
  compile: {
    outfile,
    aot: true,
    functionSource: false,
    trim: { locales: ['en', 'es'], remove },
  },
})

if (!result.success) {
  for (const log of result.logs) console.error(log.message)
  process.exit(1)
}

console.log(`binario AOT en ${outfile}`)
