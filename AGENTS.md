# AGENTS.md — git-station

TUI de git por repo (Listing → Detail → ActionPanel), keyboard-first. Bun + React 19
sobre OpenTUI. No hay server, daemon ni base de datos: solo git local.

## Cómo trabajar acá

- El usuario es un dev junior aprendiendo TypeScript y React. Explicá el porqué de
  cada cosa, de a un paso, sin jerga innecesaria.
- **No entregues la solución ni el código completo salvo que lo pida explícitamente.**
  Guiá con preguntas, pistas y el error concreto que tiene que leer.
- `.pair/config.json` define `implementador: humano`: **no edites código sin permiso
  explícito**. Bajo Pair sos navegador y sparring, no implementador.
- Pair manda el proceso: una hoja de la WBS por sesión, `/pair:start` al abrir,
  `/pair:review` antes de `/pair:done`. No agregues ni renombres hojas sin proponerlo.

## Fuentes de verdad

- Alcance: `.pair/prd/` — consultalo bajo demanda, no lo cargues entero.
- Trabajo pendiente: `.pair/wbs/hito-01.md`. La hoja es la unidad: título + un check
  de un solo renglón.
- Estética: `.pair/prototipes/*.html` es la referencia visual de autoridad y
  `src/theme.ts` la espeja. No inventes tokens: si falta uno, sale del prototipo.
- `README.md` es el boilerplate de `bun create tui` (dice "react", no menciona la app).
  No lo uses como spec.

## Comandos

| Qué                                                    | Comando                                                     |
| ------------------------------------------------------ | ----------------------------------------------------------- |
| Gate de la WBS: lint + typecheck + hints, en ese orden | `bun run gate`                                              |
| Todo el suite                                          | `bun test`                                                  |
| Un solo archivo de test                                | `bun test config` (filtro por nombre; no hay script `test`) |
| Formatear / verificar formato                          | `bun run fmt` / `bun run fmt:check`                         |
| Binario AOT (`dist/git-station`, ~77 MB)               | `bun run build`                                             |
| App en watch                                           | `bun dev`                                                   |

No hay CI ni pre-commit hooks; `bunfig.toml` solo tiene `[fmt]`: el gate sos vos
corriéndolo.

## Trampas del stack (verificadas)

- JSX es **OpenTUI**, no DOM: `jsxImportSource` es `@opentui/react`. `<div>` no existe.
- `erasableSyntaxOnly`: prohibido `enum`, `namespace` y parameter properties.
- `noPropertyAccessFromIndexSignature`: `Bun.env['HOME']`, no `Bun.env.HOME`.
- `verbatimModuleSyntax`: los tipos se importan con `import type`.
- `exactOptionalPropertyTypes`: no podés pasar `undefined` explícito a una prop opcional.
- `noUncheckedIndexedAccess`: `arr[i]` es `T | undefined`.
- `noUnusedLocals` vive en el tsconfig y `no-unused-vars` está apagado en
  `.oxlintrc.json`: un local sin usar rompe `typecheck`, no `lint`.
- `bun lint` lee `.oxlintrc.json` (reglas de oxlint 1.87) y respeta
  `options.denyWarnings: true`: un solo warning (ej. `no-explicit-any`) hace fallar
  el lint. `explicit-function-return-type` es error: anotá el retorno de cada función.
- El lint del gate corre con `--type-aware`: las ~60 reglas que necesitan tipos usan
  el checker de `bun check` en el mismo proceso, sin `typescript` ni `oxlint-tsgolint`.
  `typescript/prefer-readonly-parameter-types` está apagada a propósito en
  `.oxlintrc.json` (pedantic, 37 avisos de ruido sobre `Readonly<T>` en cada prop).
- checker, linter y formatter son de Bun (1.5): `bun check --no-script`,
  `bun lint --no-script` y `bun fmt` (config en `bunfig.toml` `[fmt]`). El
  `--no-script` es obligatorio: los scripts de package.json con el mismo nombre que un
  comando de Bun (`lint`, `fmt`, `check`, `compile`) tienen precedencia; por eso el
  script `lint` es `bun lint --no-script`, el del gate se llama `gate` y el del
  binario `build` (ese no pisa a `bun build`).
- `bun lint` no trae LSP (`--lsp` responde "Not supported"): en Helix queda vtsls
  (errores de tipos) y el lint corre solo en el gate.
- `bun check` no reporta los hints de TypeScript (suggestions, ej. `ts(80007)`):
  `scripts/hints.ts` los saca con el LanguageService del `typescript` que ya instala
  la cadena de dependencias, y el gate lo corre al final.
- `bun test` 1.5 no bloquea en matchers async: `.rejects`, `.resolves` y `toThrow()`
  sobre una promesa van con `await` o no esperan.
- `bun fmt` ordena imports y `package.json`: no ordenes a mano, corré `bun run fmt`.
- `bun fmt` ordena specifiers case-insensitive; en `.oxlintrc.json` `sort-imports`
  quedó con `ignoreCase: true` para no pelearse.
- El binario AOT (`bun run build`) lo arma `scripts/build.ts` con `Bun.build` y
  `trim.remove`: ~77 MB contra ~110 MB de `bun compile` pelado. El `--trim` del CLI
  solo saca 0.4 MB porque `@opentui/core` accede a `globalThis[símbolo]` y usa
  `bun:ffi`, entonces Bun conserva casi todas las APIs. Si la app tira
  `ERR_FEATURE_REMOVED`, sacá esa feature de `remove` en `scripts/build.ts`. El
  primer frame sale en ~35 ms contra ~200 ms de `bun run`.

## Convenciones

- `src/`: un archivo por concern (`config.ts`, `theme.ts`). Tests en `tests/*.test.ts`
  con `bun:test`.
- Tests de config: fixture con `mkdtempSync`, escribí el JSON y pasale esa ruta a
  `new Config(path)`. Nunca escribas en `~/.config/git-station`.
- `Config` guarda los defaults en campos privados y `loadConfig()` los mergea con el
  archivo del usuario; la ruta es un parámetro del constructor, no una variable de
  entorno.
- Commits: `pair: tNN — <título de la hoja>`.

## Estado

`src/index.tsx` es todavía un placeholder (`console.log`). La app OpenTUI arranca en t06.
