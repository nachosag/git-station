## Hito 5 — Commit in-app: el mensaje se escribe en la banda del panel

**Por qué este hito ahora:** es el único write de v1 que falta sin red y el primer criterio de aceptación: hoy el panel ya ejecuta stage/unstage/discard, pero `commit` no hace nada. Cierra el flujo Detail ↔ Panel con un input inline nuevo (el único pedazo de la v1 sin prototipo hasta ahora: ya está en `prototipes/ActionPanel.html`, estado con `C`).

**Qué NO entra:** fetch/pull/push (red, hito 6), el editor externo de mensajes y cualquier acción de `03-fuera-de-v1.md`. Tampoco hay confirmación extra del commit: `enter` es la confirmación. Las teclas rápidas de las acciones que todavía no tienen operación (`f`, `p`, `P`) son no-op en t39.

**Contexto mínimo:** PRD `02-alcance-v1.md` (Commit in-app, teclas rápidas), `04-requerimientos.md` (search estándar, teclado dueño del panel), `05-criterios-aceptacion.md` (punto 1). Referencia visual: `prototipes/ActionPanel.html` (estado commit: `C` abre la banda como `commit message`, hint bar `confirm: enter` · `cancel: esc`, la búsqueda y su filtro se preservan al volver).

### Hojas

- [x] t33 — operación git de commit con el mensaje recibido, con tests
- [ ] t34 — la tecla C del panel abre el input inline de commit
- [ ] t35 — enter del input crea el commit con el mensaje tipeado
- [ ] t36 — el commit refresca el estado del repo en el Detail
- [ ] t37 — esc del input cancela sin efectos y vuelve al panel
- [ ] t38 — el mensaje largo se ve truncado en la banda, sin largo máximo
- [ ] t39 — las teclas rápidas del panel ejecutan la acción marcada

## Plan

### t33 — operación git de commit con el mensaje recibido, con tests

Enunciado:
`src/core/files.ts` ya tiene las operaciones de índice y working tree (`stageFile`, `unstageFile`, `stageAllUnstaged`, `stageAllUntracked`, `unstageAll`, `discardFile`), pero no existe ninguna forma de commitear: el panel lista la acción `commit` (C) y no hay operación git detrás. Falta en la capa core la operación que recibe un repo y un mensaje ya escrito, crea un commit real con lo que está en el índice y, si git falla, rechaza con un `Error` que dice el comando y su stderr, igual que las otras operaciones. Antes de correr git rechaza con `Error` propio si el mensaje está vacío o es solo espacios (`empty commit message`) y, si el mensaje tiene algo, si no hay nada staged (`nothing staged to commit`). No valida multilínea: el core solo recorta espacios de los extremos con `trim()`, y git recibe el mensaje recortado y aplica su cleanup normal. En esta hoja no hay UI, ni red, ni input: el mensaje llega listo desde quien llama; el cableado al panel y el input inline son de t34/t35.

Ejemplo: un repo con `a.txt` staged y `b.txt` modificado sin stagear; commitear con el mensaje `arreglo del parser` deja `HEAD` apuntando a un commit nuevo con ese mensaje, `a.txt` commiteado y `b.txt` todavía en `unstaged`. Un mensaje con espacios y acentos (`año nuevo`) queda intacto en el commit. Un mensaje `""` o `"   "` rechaza con `empty commit message` sin tocar el repo; un repo sin nada en `staged` rechaza con `nothing staged to commit` sin tocar el repo; si fallan las dos cosas sale primero `empty commit message`.

Restricciones:

- La operación vive fuera de `src/core/files.ts` (idea B: archivo propio `src/core/commit.ts`), usa `runGit` de `src/core/git.ts` y no toca la UI.
- `gitOutput` se elimina: `runGit` es el único runner de git. Los usos actuales de `gitOutput` en `files.ts` pasan a `runGit` con el chequeo de `exitCode` inline, conservando el mismo texto de error (los tests de files siguen verdes).
- El commit usa la config del repo/usuario tal cual: no se pasan `-c user.name`/`user.email` ni `--no-gpg-sign`; si el usuario tiene gpg configurado, git firma.
- Los tests van en archivo propio con repos reales en `mkdtempSync`, identidad local fija del fixture (`git-station` / `test@git-station.local`, `commit.gpgsign false`), y estado verificado con `readFiles` y `git log`.

Follow up:
Idea: B — módulo propio `src/core/commit.ts` con `commit(repo, message)`, separando el concern de commit del de archivos.

    commit(repo, message):
      message = message.trim()
      si message === '' → throw Error('empty commit message')
      si readFiles(repo).staged.length === 0 → throw Error('nothing staged to commit')
      result = await runGit(repo, ['commit', '-m', message])
      si result.exitCode !== 0 → throw Error(`git commit -m ${message} failed: ${result.stderr}`)

Desvío: el mensaje se trimea en el core antes de validar y de pasarlo a git; `git commit -m` conserva espacios iniciales y el usuario prefirió no permitirlos.

Decisiones:
- `gitOutput` muere: `runGit` queda como único runner en `src/core/git.ts`; `files.ts` cambia sus usos de `gitOutput` por `runGit` + chequeo inline conservando el texto de error, y `commit.ts` usa `runGit` directo (por decisión 1a revisada: `gitOutput` era una abstracción de `runGit`).
- `commit` prevalida mensaje vacío/solo espacios con `Error` propio y "nada staged" con `readFiles(repo).staged.length === 0`, antes de llamar a git (por decisión 2b+c).
- El error de git incluye el mensaje completo: `git commit -m <mensaje> failed: <stderr>` (por decisión 4a).
- Tests con identidad local fija en el repo fixture (`git-station` / `test@git-station.local`, `commit.gpgsign false`); `commit()` no pisa identidad ni firma: producción usa el `user.name`/`user.email`/gpg del usuario (por decisión 3a).
- Validación y envío con `trim()`: no se commitea vacío ni solo espacios y el mensaje llega a git sin espacios al principio ni al final; el resto va tal cual (por decisión 5b).
- Orden: primero mensaje vacío, después nada staged (por decisión 6a).
- Textos propios en inglés corto: `empty commit message` y `nothing staged to commit` (por decisión 7a).
- Sin validación de multilínea: `git commit -m` acepta varias líneas; "una línea" es regla de la UI (por decisión 8a).

Pistas:
  - En `commit.ts` hacé `message = message.trim()` al entrar, llamá `runGit(repo, ['commit', '-m', message])` y tirá `Error('git commit -m ' + message + ' failed: ' + result.stderr)` si `exitCode !== 0`: mismo formato de error que las operaciones existentes (por la idea B y la decisión de `gitOutput` muere).
  - En `files.ts`, reemplazá cada uso de `gitOutput` por `runGit` + `if (result.exitCode !== 0) throw new Error(...)` con el mismo `args.join(' ')`: los mensajes de error actuales no cambian y los tests de files siguen verdes (por la decisión de `gitOutput` muere).
  - Para "nada staged" usá `readFiles(repo).staged.length === 0`: una sola definición de qué está staged, la misma que usa el Detail (por la decisión 2b+c).
  - Configurá la identidad local en el fixture con `gitOk(repo, 'config', ...)` antes de llamar a `commit()` y no agregues identity a la firma (por la decisión 3a y la restricción de identidad).
  - Los tests van en archivo propio con `mkdtempSync` y `initRepo`, como `files-discard.test.ts`, para no pelear con `max-lines` (por la idea B y la restricción de tests).

Verificación: código — `bun test commit` y `bun run gate`:
  - `commit(repo, 'arreglo del parser')` con `a.txt` staged y `b.txt` modificado: `readFiles` deja `staged` vacío y `b.txt` en `unstaged`; `git log -1 --format=%s` es `arreglo del parser`.
  - `commit(repo, 'año nuevo')` con un archivo de nombre con espacios y acentos staged: `%B` contiene `año nuevo`.
  - con `user.name=git-station` y `user.email=test@git-station.local` en la config local del repo, `commit(repo, 'x')` deja `%an <%ae>` = `git-station <test@git-station.local>` (no pisa la identidad).
  - `commit(repo, '')` y `commit(repo, '   ')` rechazan `empty commit message`; `staged` y `HEAD` quedan igual.
  - `commit(repo, 'msg')` con solo un modificado unstaged rechaza `nothing staged to commit`; `readFiles` y `HEAD` quedan igual.
  - `commit(repo, '  arreglo  ')` con algo staged no rechaza y `%s` es `arreglo` (el core recorta los dos extremos).
  - `commit(repo, '   ')` sin nada staged rechaza `empty commit message` (orden mensaje → staged).
  - `commit(repo, 'fallo')` con `.git/index.lock` presente rechaza `/git commit -m fallo failed:[\s\S]*index\.lock/u`; `HEAD` y `staged` quedan intactos.
  - `commit(repo, 'linea1\nlinea2')` deja `%B` con las dos líneas.
