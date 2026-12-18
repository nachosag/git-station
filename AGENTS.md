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

| Qué                                            | Comando                                                     |
| ---------------------------------------------- | ----------------------------------------------------------- |
| Gate de la WBS: lint + typecheck + hints, en ese orden | `bun run gate`                                       |
| Todo el suite                                  | `bun test`                                                  |
| Un solo archivo de test                        | `bun test config` (filtro por nombre; no hay script `test`) |
| Formatear / verificar formato                  | `bun run fmt` / `bun run fmt:check`                         |
| App en watch                                   | `bun dev`                                                   |

No hay CI, ni pre-commit hooks, ni `bunfig.toml`: el gate sos vos corriéndolo.

## Trampas del stack (verificadas)

- JSX es **OpenTUI**, no DOM: `jsxImportSource` es `@opentui/react`. `<div>` no existe.
- `erasableSyntaxOnly`: prohibido `enum`, `namespace` y parameter properties.
- `noPropertyAccessFromIndexSignature`: `Bun.env['HOME']`, no `Bun.env.HOME`.
- `verbatimModuleSyntax`: los tipos se importan con `import type`.
- `exactOptionalPropertyTypes`: no podés pasar `undefined` explícito a una prop opcional.
- `noUncheckedIndexedAccess`: `arr[i]` es `T | undefined`.
- `noUnusedLocals` vive en el tsconfig y `no-unused-vars` está apagado en oxlint: un
  local sin usar rompe `typecheck`, no `lint`.
- oxlint usa `denyWarnings: true`: un solo warning (ej. `no-explicit-any`) hace fallar
  el lint. `explicit-function-return-type` es error: anotá el retorno de cada función.
- checker y formatter son de Bun: typecheck es `bun check --no-script` y formatter es
  `bun fmt` (config en `bunfig.toml` `[fmt]`). El `--no-script` es obligatorio: los
  scripts de package.json con el mismo nombre que un comando de Bun (como `lint`)
  tienen precedencia y te secuestran el comando; el script del gate se llama `gate`.
- `bun check` no reporta los hints de TypeScript (suggestions, ej. `ts(80007)`):
  `scripts/hints.ts` los saca con el LanguageService del `typescript` que ya instala
  la cadena de dependencias, y el gate lo corre al final.
- `bun fmt` ordena imports y `package.json`: no ordenes a mano, corré `bun run fmt`.
- `bun fmt` ordena specifiers case-insensitive; oxlint `sort-imports` quedó con
  `ignoreCase: true` para no pelearse. Cuando Bun 1.5 traiga `bun lint`, migrar oxlint
  (lee el `.oxlintrc.json` directo) y usar `--max-warnings=0` para no perder el
  `denyWarnings`.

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
