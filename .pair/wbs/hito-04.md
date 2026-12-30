## Hito 4 — ActionPanel ejecuta las acciones locales

**Por qué este hito ahora:** el cascarón del panel ya abre, navega, busca y togglea descripciones, pero `enter` no hace nada. Sin red y sin input inline, este hito deja el flujo Detail ↔ Panel operativo de punta a punta y es el primer write real del panel.

**Qué NO entra:** commit in-app (input inline del panel), fetch/pull/push (red), la confirmación de salida y cualquier acción de `03-fuera-de-v1.md`. Todo es git local contra el repo abierto.

**Contexto mínimo:** PRD `02-alcance-v1.md` (tabla de acciones, destructivas), `04-requerimientos.md` (confirmación explícita obligatoria, nunca red por iniciativa propia), `05-criterios-aceptacion.md` (punto 2).

### Hojas

- [x] t24 — operaciones git de stage/unstage (all y por archivo) con tests
- [x] t25 — operación git de discard de archivo con tests
- [x] t26 — enter ejecuta stage all del grupo unstaged y refresca el estado del repo
- [x] t27 — enter ejecuta stage all del grupo untracked y refresca el estado del repo
- [x] t28 — enter ejecuta unstage all y refresca el estado del repo
- [x] t29 — enter ejecuta stage/unstage del archivo del cursor y refresca el estado del repo
- [x] t30 — discard pide confirmación explícita antes de tocar el archivo
- [x] t32 — estandarizar la salida de errores de la app por la consola overlay

## Plan

### t24 — operaciones git de stage/unstage (all y por archivo) con tests

Enunciado:
`src/core/files.ts` ya tiene `stageFile(repo, path)` y `unstageFile(repo, path, oldPath?)` (por archivo, con tests en `tests/core/files.test.ts`), pero las acciones "all" del panel no tienen operación git detrás. Faltan tres operaciones en la misma capa, junto a esas dos, que trabajan contra el repo abierto y, si git falla, rechazan con un `Error` que dice el comando y su stderr, igual que hoy: `stageAllUnstaged(repo)` stagea todas las modificaciones y borrados de archivos tracked (no toca untracked); `stageAllUntracked(repo)` stagea todos los untracked (no arrastra modificados de tracked) y si no hay ninguno es un no-op silencioso; `unstageAll(repo)` saca todo del índice y lo devuelve a unstaged/untracked, y si el repo no tiene commits (unborn HEAD) falla con el error de git tal cual, sin fallback. Sin UI ni red: el cableado al panel es de las hojas siguientes, y los errores se muestran en la consola overlay desde quien llama (`console.error`, como ya hace `Detail` en `toggleStage`); el no-op no loguea nada, la consola solo muestra fallos reales.

Ejemplo: un repo con `t.txt` modificado (tracked) y `nuevo.txt` sin trackear: `stageAllUnstaged` deja `t.txt` en staged y `nuevo.txt` en untracked; `stageAllUntracked` deja `nuevo.txt` en staged sin tocar `t.txt`; `unstageAll` deja todo como al principio. Un archivo con espacios y acentos (`año nuevo.txt`) llega intacto. Un repo recién `git init` con algo staged hace rechazar `unstageAll` y el estado queda igual.

Restricciones:

- Las operaciones viven en `src/core/files.ts` y usan `runGit` (y `readFiles`), sin tocar `stageFile`/`unstageFile`.
- No hay UI nueva ni cambios en `Panel.tsx`/`Detail.tsx`.
- Los tests van en `tests/core/files.test.ts` con repos reales en `mkdtempSync` y estado verificado con `readFiles`.

Follow up:
Idea: A — tres funciones espejo en `src/core/files.ts`, una por acción del panel, cada una con sus tests al lado de los de `stageFile`/`unstageFile`.

    stageAllUnstaged(repo): git add -u
    stageAllUntracked(repo):
      paths = readFiles(repo).untracked.map(p => p.path)
      si paths está vacía: return          // no-op silencioso; git add -- sin paths stagea todo
      git add -- ...paths
    unstageAll(repo): git restore --staged -- .
    // las tres: si exitCode !== 0 → throw Error('git <args> falló: <stderr>') (mismo patrón que gitOutput)

Desvío: los tests de las tres funciones `all` viven en `tests/core/files-bulk.test.ts`, y `tests/core/files.test.ts` quedó idéntico a HEAD. Motivo: `max-lines` (300, pedantic con `denyWarnings`) rompía el lint al sumarlos, y se descartaron `eslint-disable` y overrides en `.oxlintrc.json`.

Decisiones:
- `stageAllUnstaged` usa `git add -u`: stagea solo tracked (modificados y borrados) y no toca untracked, con un solo comando.
- `stageAllUntracked` llama `readFiles(repo)` adentro y usa `.untracked`: una sola definición de "qué es untracked" y firma igual a las otras dos; corta sin correr git si la lista está vacía porque `git add --` sin paths stagea todo el árbol.
- `unstageAll` usa `git restore --staged -- .`, espejo de `unstageFile`; en repo sin commits falla con exit 128 y el rechazo se propaga sin fallback a `reset`.
- Nombres: `stageAllUnstaged`, `stageAllUntracked`, `unstageAll`.
- Errores con el patrón de `gitOutput` (rechazo con comando y stderr); nada se silencia; el `console.error` a la consola overlay lo hace quien llama. El no-op de untracked vacío no loguea.
- Tests nuevos en `tests/core/files.test.ts`, tres `describe`, con repos reales en `mkdtempSync` y estado verificado con `readFiles`.

Verificación: código — `bun test files` y `bun run gate`:
  - `stageAllUnstaged` stagea un modificado y un borrado tracked y deja el untracked en su grupo.
  - `stageAllUntracked` stagea todos los untracked (incluido uno con espacios y acentos) sin arrastrar modificados tracked.
  - `stageAllUntracked` sin untracked no cambia nada (un modificado tracked queda en unstaged).
  - `unstageAll` devuelve a unstaged/untracked todo lo que estaba en staged (incluido un rename).
  - `unstageAll` en un repo sin commits rechaza y deja el estado igual.
  - un fallo de git rechaza y no cambia el estado.

### t25 — operación git de discard de archivo con tests

Enunciado:
`src/core/files.ts` ya tiene las operaciones de stage/unstage (`stageFile`, `unstageFile`, `stageAllUnstaged`, `stageAllUntracked`, `unstageAll`), pero ninguna forma de descartar los cambios de un archivo. Falta en la misma capa `discardFile(repo, path)`: descarta el cambio del working tree de un archivo tracked devolviéndolo a lo que hay en el índice (`git restore -- <path>`), sin tocar el índice: lo staged se conserva. Si git falla rechaza con un `Error` que dice el comando y su stderr, igual que las otras operaciones. No borra archivos untracked ni toca lo staged: un archivo que solo está en staged es un no-op silencioso (git sale 0 y no cambia nada), y un archivo untracked o inexistente rechaza con el error de git tal cual, sin validar antes con `readFiles`. Sin UI ni red: el cableado al panel y la confirmación explícita son de t30; los errores los muestra quien llama (`console.error`, como `Detail` en `toggleStage`); el no-op no loguea nada.

Ejemplo: un repo con `t.txt` commiteado y modificado en el working tree: descartar `t.txt` lo devuelve al contenido del commit y `readFiles` deja `unstaged` vacío. Un archivo con cambios staged y además un cambio posterior en el working tree conserva lo staged y pierde solo lo unstaged. Un archivo borrado del working tree vuelve a aparecer. Un archivo con espacios y acentos (`año nuevo.txt`) se descarta intacto.

Follow up:
Idea: A — `discardFile` espejo de lo unstaged en `src/core/files.ts`: descarta el cambio del working tree con `git restore -- <path>` y no toca el índice.

    discardFile(repo, path): git restore -- <path>
    // si git falla → Error con el comando y su stderr (patrón de gitOutput)

Decisiones:
- Nombre y firma `discardFile(repo, path): Promise<void>`, espejo de `stageFile`; sin `oldPath` porque un rename en el working tree se ve como `D` + untracked y `git restore -- <path>` no lo necesita.
- Deja que git decida: `git restore -- <path>` vía `gitOutput`; un archivo solo-staged es no-op silencioso y untracked/inexistente rechaza con el error de git, sin validar antes con `readFiles`.
- Tests nuevos en `tests/core/files-discard.test.ts`, archivo propio para no chocar con `max-lines` 300 ni meter una operación por archivo en `files-bulk.test.ts`.
- Errores con el patrón de `gitOutput` (rechazo con comando y stderr); el `console.error` a la consola overlay lo hace quien llama y el no-op no loguea.

Pistas:
  - Usá `gitOutput(repo, ['restore', '--', path])`: ya arma el rechazo con comando y stderr, mismo patrón que `stageFile`/`unstageFile`; evita duplicar el manejo del exit code (por la idea A).
  - Los tests van en `tests/core/files-discard.test.ts` con repos reales en `mkdtempSync` y estado verificado con `readFiles`, como los de `files.test.ts` (por la decisión del archivo nuevo).

Verificación: código — `bun test files-discard` y `bun run gate`:
  - `discardFile(repo, 'b.txt')` devuelve al contenido del índice una modificación unstaged: `readFiles` queda vacío y el archivo en disco dice el contenido del commit.
  - `discardFile(repo, 'b.txt')` recupera un archivo tracked borrado del working tree: vuelve a existir con el contenido del commit y `readFiles` queda vacío.
  - `discardFile(repo, 'b.txt')` con `b.txt` staged y además modificado en el working tree conserva lo staged y pierde solo lo unstaged: `readFiles` deja `b.txt` en `staged` (M) y `unstaged` vacío, y el archivo dice el contenido staged.
  - `discardFile(repo, 'año nuevo.txt')` con espacios y acentos descarta intacto: vuelve al contenido del índice y `unstaged` queda vacío.
  - `discardFile(repo, 'c.txt')` sobre un archivo solo-staged es no-op silencioso: no rechaza, `readFiles` mantiene `c.txt` en `staged` (A) y el archivo en disco queda igual.
  - `discardFile(repo, 'c.txt')` sobre un archivo untracked rechaza con el comando y su stderr, sin borrar el archivo: rechaza con un `Error` que empieza con `git restore -- c.txt falló:` y stderr no vacío; `c.txt` sigue untracked en `readFiles` y sigue en disco.
  - `discardFile(repo, 'b.txt')` cuando git falla rechaza con el comando y su stderr y el estado queda intacto: con `.git/index.lock` presente rechaza `/git restore -- b\.txt falló:[\s\S]*index\.lock/u` y `b.txt` sigue modificado en `unstaged`.

### t26 — enter ejecuta stage all del grupo unstaged y refresca el estado del repo

Enunciado:
El ActionPanel ya abre, navega, busca y togglea descripciones, y su hint anuncia `run: enter`, pero `enter` no ejecuta nada. Esta hoja cablea el primer write real del panel: con una acción efectiva seleccionada, `enter` corre la operación git de esa acción —en esta hoja, `stage all` del grupo unstaged, que delega en la operación de stage all unstaged ya existente— y, si sale bien, refresca el estado del repo abierto para que el Detail y el propio panel muestren los archivos ya movidos de unstaged a staged.

Ejemplo: un repo con `a.txt` modificado (tracked) y otro archivo untracked, el Detail abierto, el panel abierto con el cursor en `stage all` de la categoría `unstaged` y `enter` apretado: el tracked modificado pasa a `staged`, el untracked queda en `untracked`, el Detail y los grupos del panel se re-leen del repo y la categoría `unstaged` del panel desaparece si ya no quedan archivos.

Restricciones:

- El panel no importa ni llama operaciones git: solo reporta qué acción se eligió (`id`); la orquestación —guard de escritura, operación, refresco y error— vive del lado de `Detail`, que ya tiene `repo.path`, `onRefresh` y el patrón `writing` de `toggleStage`.
- El despacho de `id` a operación es una tabla, sin `switch` de ids.
- Solo `stage all` del grupo unstaged ejecuta algo en esta hoja; las demás acciones del panel (commit, fetch/pull/push, refresh status, file-*) quedan como están y no rompen nada al apretar `enter`. Las teclas rápidas (`s`, `f`, etc.) y el mouse no entran.
- Sin red, sin input inline, sin confirmación nueva y sin UI nueva: el error de git va a la consola overlay (`console.error`), como en `toggleStage`; mostrarlo en el panel es t32.
- Los tests no tocan repos reales del usuario: fixtures con `mkdtempSync`.

Follow up:
Idea: B+C — el panel delega el `id` elegido en `Detail`, que orquesta (guard, refresh, error) y consulta una tabla `id → operación git`, sin `switch`.

    Panel (enter): void props.onAction(efectivo.id)

    Detail.runAction(id):
      op = OPS[id]
      si op no existe: return
      si writing.current: return
      writing.current = true
      try { await op(props.repo.path); await props.onRefresh() }
      catch e { console.error(e) }
      finally { writing.current = false }

Decisiones:
- La tabla `OPS` vive en `src/ui/actions.ts` junto a `ACTIONS`, con `Action.id` tipado como unión de ids y `OPS` como mapa parcial `Partial<Record<ActionId, Op>>` (porque hay acciones sin operación todavía).
- `enter` sobre una acción sin fila en `OPS` es no-op silencioso, sin log ni aviso.
- Tras una acción exitosa el panel se cierra y se vuelve al Detail ya refrescado.
- Error de git: `console.error` a la consola overlay, el guard se libera y el estado queda intacto, sin cambio de UI; mostrar el error en el panel es t32.
- Si la acción falla, el panel queda abierto (solo `console.error`) para reintentar o cerrar con `x`.
- Las acciones del panel reusan el mismo ref `writing` de `Detail` que `toggleStage`: un solo guard de write de git sobre el índice.

Pistas:
  - Reusá el patrón de `toggleStage` en `Detail.tsx` (guard `writing`, `console.error`, `await onRefresh()`): ya es el contrato de la casa para "operación git + refresco + error" (por la idea B+C).
  - `Panel` ya tiene `efectivo` y el `HintBar` con `run: enter`: conectar `key.name === 'enter'` a `props.onAction(efectivo.id)` sin importar nada de git (por la idea).
  - Las operaciones `stageAllUnstaged`, `stageAllUntracked`, `unstageAll`, `stageFile`, `unstageFile` y `discardFile` ya existen en `src/core/files.ts` con tests: no escribas operaciones git nuevas (por t24 y t25).

Verificación: visual — pasos numerados sobre un repo de prueba en /tmp:
  1. Repo de prueba: `git init`, commit de `a.txt`, después modificar `a.txt` y crear `nuevo.txt` sin trackear. Abrir la app (`bun dev`) con ese repo visible en el Listing.
  2. `enter` en el repo → Detail: `a.txt` en `unstaged (1)`, `nuevo.txt` en `untracked (1)`.
  3. `p` → panel; cursor en `stage all` de `unstaged`; `enter` → el panel se cierra y el Detail muestra `a.txt` en `staged (1)`, `unstaged` desaparece y `nuevo.txt` sigue en `untracked (1)`.
  4. `p` de nuevo → la categoría `unstaged` ya no está en el panel; `enter` sobre `refresh status` y sobre `fetch` no hace nada (no cierra el panel, no loguea); cerrar con `x`.
  5. Fallo: dejar `.git/index.lock` en ese repo, modificar `a.txt`, `p` → `enter` en `stage all` → la consola overlay (`c`) muestra el error de git, el panel queda abierto y el Detail conserva `a.txt` en `unstaged`; cerrar con `x`.
  6. `bun run gate` pasa limpio.


### t27 — enter ejecuta stage all del grupo untracked y refresca el estado del repo

Enunciado:
El ActionPanel ya ejecuta `stage all` del grupo unstaged desde `enter`, pero la acción `stage all` de la categoría `untracked` no hace nada: su id (`stage-all-untracked`) no tiene fila en la tabla `OPERATIONS`. Esta hoja cablea esa fila para que, con la acción efectiva seleccionada en `untracked`, `enter` corra `stageAllUntracked` sobre el repo abierto y, si sale bien, refresque el estado y cierre el panel de vuelta al Detail ya actualizado: los untracked pasan a staged y los tracked modificados quedan en unstaged, sin tocarse.

Ejemplo: repo con `a.txt` modificado (tracked) y `nuevo.txt` sin trackear; Detail abierto, `p`, cursor en `stage all` de la categoría `untracked`, `enter`: `nuevo.txt` aparece en `staged`, `a.txt` sigue en `unstaged`, y la categoría `untracked` desaparece del panel y del Detail al refrescar si no quedan más archivos sin trackear.

Restricciones:

- La única pieza de código nueva es la fila en `OPERATIONS` de `src/ui/actions.ts`; `Detail.tsx` y `Panel.tsx` no cambian (el guard `writing`, el refresco, el cierre del panel y el `console.error` ya vienen de t26).
- Sin teclas rápidas nuevas, sin UI nueva, sin red y sin confirmación nueva.
- Las demás acciones sin fila (`commit`, `fetch`, `pull`, `push`, `refresh-status`, `unstage-all`, `file-stage`, `file-discard`) siguen siendo no-op silencioso al apretar `enter`.

Follow up:
Idea: A — una fila más en la tabla `OPERATIONS` de `src/ui/actions.ts`, que apunta a `stageAllUntracked`; toda la orquestación la aporta `runAction` de `Detail` desde t26.

    // src/ui/actions.ts
    import { stageAllUnstaged, stageAllUntracked } from '../core/files.ts'
    OPERATIONS = {
      'stage-all-unstaged': stageAllUnstaged,
      'stage-all-untracked': stageAllUntracked,
    }

Decisiones:
- Una fila en `OPERATIONS` y nada más: `runAction` de `Detail` ya cubre el guard `writing`, el `await onRefresh()`, el cierre del panel y el `console.error` (por t26).
- `stage-all-untracked` se despacha a `stageAllUntracked` de `src/core/files.ts`: la no-op silenciosa con la lista vacía ya la definió t24, y el panel además oculta la categoría si no hay untracked.
- Sin tecla rápida para `stage all` de untracked: la hoja queda solo en `enter`, como el resto de las acciones que no traen `key`.
- Verificación visual, sin tests nuevos: la hoja no agrega lógica propia y el suite no tiene tests de `Detail`/`Panel`.

Pistas:
  - Agregá la fila junto a la de `stage-all-unstaged` en `OPERATIONS` (`src/ui/actions.ts`): la tabla ya es un mapa parcial por `ActionID`, así que alcanza con la entrada nueva (por la idea A).
  - No toques `Detail.tsx` ni `Panel.tsx`: `Panel` ya manda el id efectivo y `Detail.runAction` ya ejecuta la operación y refresca (por la decisión de una fila y nada más).
  - Sumá `stageAllUntracked` al import que ya trae `stageAllUnstaged` y corré `bun run fmt` si hace falta: `bun fmt` es el que ordena specifiers (por la convención de la casa).

Verificación: visual — pasos numerados sobre un repo de prueba en /tmp:
  1. Repo de prueba: `git init`, commit de `a.txt`, después modificar `a.txt` y crear `nuevo.txt` sin trackear. Abrir la app (`bun dev`) con ese repo visible en el Listing.
  2. `enter` en el repo → Detail: `a.txt` en `unstaged (1)`, `nuevo.txt` en `untracked (1)`.
  3. `p` → panel; cursor en `stage all` de `untracked`; `enter` → el panel se cierra y el Detail muestra `nuevo.txt` en `staged (1)`, `a.txt` sigue en `unstaged (1)` y `untracked` desaparece.
  4. `p` de nuevo → la categoría `untracked` ya no está; `enter` sobre `refresh status` y sobre `fetch` no hace nada (no cierra el panel, no loguea); cerrar con `x`.
  5. Fallo: dejar `.git/index.lock` en ese repo, crear otro archivo untracked, `p` → `enter` en `stage all` de `untracked` → la consola overlay (`c`) muestra el error de git, el panel queda abierto y el Detail conserva el archivo en `untracked`; cerrar con `x`.
  6. `bun run gate` pasa limpio.

### t28 — enter ejecuta unstage all y refresca el estado del repo

Enunciado:
El ActionPanel ya ejecuta `stage all` de los grupos unstaged y untracked desde `enter`, pero la acción `unstage all` de la categoría `staged` no hace nada: su id (`unstage-all`) no tiene fila en la tabla `OPERATIONS`. Esta hoja cablea esa fila para que, con la acción efectiva seleccionada en `staged`, `enter` corra `unstageAll` sobre el repo abierto y, si sale bien, refresque el estado y cierre el panel de vuelta al Detail ya actualizado: los archivos staged vuelven a `unstaged` (modificados o borrados) o a `untracked` (agregados nuevos), y la categoría `staged` desaparece del panel y del Detail si no queda nada.

Ejemplo: un repo con `a.txt` modificado y stageado y `nuevo.txt` agregado y stageado, el Detail abierto, el panel abierto con el cursor en `unstage all` de la categoría `staged` y `enter` apretado: el panel se cierra, `a.txt` pasa a `unstaged`, `nuevo.txt` vuelve a `untracked` como `?` y la categoría `staged` desaparece.

Restricciones:

- La única pieza de código nueva es la fila en `OPERATIONS` de `src/ui/actions.ts`; `Detail.tsx` y `Panel.tsx` no cambian (el guard `writing`, el refresco, el cierre del panel y el `console.error` ya vienen de t26).
- Sin teclas rápidas nuevas, sin UI nueva, sin red y sin confirmación nueva.
- Las demás acciones sin fila (`commit`, `fetch`, `pull`, `push`, `refresh-status`, `file-stage`, `file-discard`) siguen siendo no-op silencioso al apretar `enter`.
- Sobre un repo sin commits (unborn HEAD), `unstageAll` rechaza con el error de git (t24): `runAction` lo manda a la consola overlay, deja el panel abierto y no cambia el estado.

Follow up:
Idea: A — una fila más en la tabla `OPERATIONS` de `src/ui/actions.ts`, que apunta a `unstageAll`; toda la orquestación la aporta `runAction` de `Detail` desde t26.

    // src/ui/actions.ts
    import { stageAllUnstaged, stageAllUntracked, unstageAll } from '../core/files.ts'
    OPERATIONS = {
      'stage-all-unstaged': stageAllUnstaged,
      'stage-all-untracked': stageAllUntracked,
      'unstage-all': unstageAll,
    }

Decisiones:
- Una fila en `OPERATIONS` y nada más: `runAction` de `Detail` ya cubre el guard `writing`, el `await onRefresh()`, el cierre del panel y el `console.error` (por t26).
- `unstage-all` se despacha a `unstageAll` de `src/core/files.ts`: el rechazo en repo sin commits ya lo definió t24 y `runAction` lo loguea sin cerrar el panel.
- Sin tecla rápida para `unstage all`: la hoja queda solo en `enter`, como el resto de las acciones sin `key`.
- Verificación visual, sin tests nuevos: la hoja no agrega lógica propia y el suite no tiene tests de `Detail`/`Panel`.

Pistas:
  - Agregá la fila junto a las de stage all en `OPERATIONS` (`src/ui/actions.ts`): la tabla ya es un mapa parcial por `ActionID`, así que alcanza con la entrada nueva (por la idea A).
  - No toques `Detail.tsx` ni `Panel.tsx`: `Panel` ya manda el id efectivo y `Detail.runAction` ya ejecuta la operación, refresca y cierra (por la decisión de una fila y nada más).
  - Sumá `unstageAll` al import que ya trae `stageAllUnstaged` y corré `bun run fmt` si hace falta: `bun fmt` es el que ordena specifiers (por la convención de la casa).

Verificación: visual — pasos numerados sobre un repo de prueba en /tmp:
  1. Repo de prueba: `git init`, commit de `a.txt`, después modificar `a.txt` y crear `nuevo.txt`; stagear los dos (`git add -A`). Abrir la app (`bun dev`) con ese repo visible en el Listing.
  2. `enter` en el repo → Detail: `a.txt` (M) y `nuevo.txt` (A) en `staged (2)`, sin `unstaged` ni `untracked`.
  3. `p` → panel; cursor en `unstage all` de la categoría `staged`; `enter` → el panel se cierra y el Detail muestra `a.txt` en `unstaged (1)`, `nuevo.txt` en `untracked (1)` y `staged` desaparece.
  4. `p` de nuevo → la categoría `staged` ya no está en el panel; `enter` sobre `refresh status` y sobre `fetch` no hace nada (no cierra el panel, no loguea); cerrar con `x`.
  5. Fallo: repo con `git init` y un archivo staged sin commits (unborn HEAD): `enter` → Detail, `p` → `enter` en `unstage all` → la consola overlay (`c`) muestra el error de git, el panel queda abierto y el Detail conserva el archivo en `staged`; cerrar con `x`.
  6. `bun run gate` pasa limpio.

### t29 — enter ejecuta stage/unstage del archivo del cursor y refresca el estado del repo

Enunciado:
El ActionPanel ya abre, navega, busca y togglea descripciones, y `enter` ya ejecuta las acciones de repo del panel (`stage all` de unstaged y untracked, `unstage all`), pero la acción de archivo de la categoría `file` no hace nada: su id (`file-stage`) no tiene operación en la tabla que despacha `enter`, y además el panel la muestra siempre con el label `stage/unstage`, aunque el cursor esté sobre un archivo ya staged. Esta hoja cablea `enter` sobre la acción de archivo: tiene que ejecutar stage o unstage según el grupo de la fila del cursor en el Detail y refrescar el estado del repo abierto, y el panel tiene que ofrecer una sola acción con el label que corresponde —`stage` si la fila está en unstaged o untracked, `unstage` si está en staged— en vez de `stage/unstage`.

Ejemplo: en el Detail con `b.txt` modificado en unstaged, el cursor sobre esa fila y `p` apretado, la categoría `file` muestra `stage`; `enter` stagea `b.txt`, cierra el panel, refresca el Detail y el archivo aparece en `staged` con el cursor siguiendo a `b.txt`. Si el cursor está sobre una fila de `staged`, la categoría `file` muestra `unstage`; `enter` destagea el archivo y lo devuelve a `unstaged` o `untracked` según corresponda, también con el panel cerrado y el cursor sobre el archivo movido. Si el archivo es un rename staged (`viejo → nuevo`), el destage usa los dos paths y el rename se deshace del índice completo.

Restricciones:

- Stage/unstage no es destructivo: no lleva confirmación explícita.
- El panel muestra una sola acción de archivo para stage/unstage, con label `stage` o `unstage` y desc propio (`stage this file` / `unstage this file`), según el grupo de la fila del cursor; `file-discard` sigue visible en todos los grupos y es t30.
- La acción de archivo comparte la orquestación de `runAction`: guard de escritura en vuelo (el mismo `writing` de `space`), refresco con `onRefresh()`, cierre del panel solo si la operación y el refresco salen bien, y error de git a la consola overlay (`console.error`) dejando el panel abierto y el estado intacto.
- Después del refresco el cursor sigue al archivo movido, igual que `space`.
- `space` en el Detail queda como está: esta hoja solo cablea `enter` del panel.
- Sin teclas rápidas nuevas, sin mouse, sin UI nueva, sin red y sin input inline.
- Un path puede estar en dos grupos a la vez: la acción depende del grupo de la fila del cursor, no solo del path.
- Repo sin archivos: la categoría `file` no aparece y no hay acción que ejecutar.
- Paths con espacios y acentos tienen que sobrevivir al comando.

Follow up:
Idea: C — dos tablas por ámbito: `OPERATIONS` sigue siendo solo de acciones de repo con su firma `(repo)` y `FILE_OPERATIONS` aloja las de archivo con la firma que necesita el archivo; el label `stage`/`unstage` son dos acciones con id propio filtradas por el grupo del cursor.

    // src/ui/actions.ts
    type FileOp = (repo, file: FileEntry) => Promise<void>
    Action.when?: 'staged' | 'pending'    // ausente = visible siempre

    ACTIONS:
      { id: 'file-stage',   category: 'file', label: 'stage',   desc: 'stage this file',   when: 'pending' }
      { id: 'file-unstage', category: 'file', label: 'unstage', desc: 'unstage this file', when: 'staged'  }
      // file-discard queda sin when: se muestra en cualquier grupo

    FILE_OPERATIONS:
      'file-stage':   (repo, file) => stageFile(repo, file.path)
      'file-unstage': (repo, file) => unstageFile(repo, file.path, file.oldPath)

    // Panel: filtra visibles con when según props.group
    visible(a) = a.when === undefined || (a.when === 'staged') === (props.group === 'staged')

    // Detail: runAction(id) con orquestación única
    if writing.current || !props.repo: return
    fileOp = id ? FILE_OPERATIONS[id] : undefined
    repoOp = id ? OPERATIONS[id] : undefined
    row = rows[selected]
    if fileOp && !row: return
    writing.current = true
    if fileOp: followPath.current = row.file.path
    try:
      op = fileOp ?? repoOp
      if op: await (fileOp ? fileOp(repo.path, row.file) : repoOp(repo.path))
      else: return
      await props.onRefresh()
      setOpen(false)
    catch e:
      followPath.current = null
      console.error(e)
    finally:
      writing.current = false

Decisiones:
- Dos tablas por ámbito (`OPERATIONS` para repo, `FILE_OPERATIONS` para archivo) porque las firmas son distintas y las ops de repo no deben cargar un archivo que no usan.
- Dos acciones con id propio (`file-stage` label `stage`, `file-unstage` label `unstage`) con desc propio: el id mapea 1:1 a una operación, la búsqueda matchea el label real y ninguna operación inspecciona el grupo.
- `Action.when?: 'staged' | 'pending'` (ausente = visible siempre): `Panel` filtra por grupo sin hardcodear ids.
- Adapters en `FILE_OPERATIONS` a `stageFile` y `unstageFile` (con `oldPath`): `src/core/files.ts` y sus tests quedan intactos.
- `runAction` sigue siendo el único lugar de la orquestación (guard, refresco, cierre del panel, `console.error`); si la operación falla el panel queda abierto.
- El cursor sigue al archivo movido con el `followPath` que ya usa `space`.
- `space` (`toggleStage`) queda como está: la hoja solo cablea `enter`.

Pistas:
  - Reusá el patrón de `toggleStage` en `Detail.tsx` (`writing`, `followPath`, `console.error`) y el `await onRefresh()` + `setOpen(false)` que ya tiene `runAction`; no escribas una tercera orquestación (por la idea C).
  - `Panel` ya recibe `props.group: FileGroup | null` y arma `visibles` con un `.filter`: sumale ahí la condición de `when` y no cambies nada más del render (por la decisión del campo `when`).
  - Importá `FileEntry` con `import type` en `actions.ts` (`verbatimModuleSyntax`) y corré `bun run fmt` para el orden de imports (por las trampas del stack).
  - No toques `src/core/files.ts`: las operaciones de stage/unstage por archivo ya existen y tienen tests (por la decisión de adapters).

Verificación: visual — correr `bun dev` sobre un repo de prueba en /tmp y recorrer el flujo Detail ↔ Panel:
  1. Repo de prueba: `git init`, commit de `a.txt` y `b.txt`; modificar `a.txt` sin stagear (unstaged), modificar `b.txt` y stagearlo (staged), y crear `nuevo.txt` sin trackear (untracked). Abrir la app (`bun dev`) con ese repo visible en el Listing y entrar con `enter`.
  2. Cursor sobre `a.txt` (unstaged) → `p`: la categoría `file` muestra `stage` (con `+`, desc `stage this file`) y no `stage/unstage`; `enter` → el panel se cierra, `a.txt` pasa a `staged`, los contadores se actualizan y el cursor queda sobre `a.txt`.
  3. Cursor sobre una fila de `staged` → `p`: la categoría `file` muestra `unstage`; `enter` → el panel se cierra y el archivo vuelve a `unstaged` (o a `untracked` si era nuevo), con el cursor sobre ese archivo.
  4. Rename staged: commitear `viejo.txt` y después `git mv viejo.txt nuevo.txt` en el repo; cursor sobre la fila `viejo → nuevo` en staged → `p` muestra `unstage`; `enter` → el panel se cierra y el rename se deshace del índice completo (`staged` queda vacío para esos paths; `viejo.txt` aparece en `unstaged` y `nuevo.txt` en `untracked`).
  5. Fallo: dejar `.git/index.lock` en el repo y tocar un archivo; pararse sobre su fila → `p` → `enter` → la consola overlay (`c`) muestra el error de git, el panel queda abierto y el archivo sigue en su grupo; cerrar con `x`.
  6. `space` sobre un archivo en el Detail sigue stageando/destageando igual que antes, y `bun run gate` pasa limpio.

### t30 — discard pide confirmación explícita antes de tocar el archivo

Enunciado:
El ActionPanel ya ejecuta las acciones de repo y de archivo desde `enter`, pero `discard changes` (id `file-discard`, `danger: true`, visible en los tres grupos) no tiene fila en las tablas de operaciones: `enter` sobre ella es no-op silencioso y no toca nada. Falta cablear la acción a `discardFile(repo, file.path)` y, porque es destructiva, exigir confirmación explícita antes de tocar el archivo: `enter` sobre una acción destructiva la arma en vez de ejecutarla y un segundo `enter` la ejecuta; cualquier otra tecla la desarma y hace lo suyo. Armada, la fila reemplaza su label por `press enter to confirm` en `warning` y conserva su descripción; el HintBar queda igual (`run: enter`). En modo búsqueda (`?`), `enter` sigue confirmando la query y no arma ni ejecuta.

Ejemplo: repo con `a.txt` modificado en unstaged, el Detail abierto, el cursor sobre esa fila y `p` apretado: la categoría `file` muestra `discard changes` en warning; `enter` → la fila pasa a `press enter to confirm` (warning), el HintBar sigue diciendo `run: enter`, y `a.txt` sigue modificado en disco y en `unstaged`; `enter` de nuevo → el panel se cierra, `a.txt` vuelve al contenido del índice y `unstaged` desaparece. Si en vez del segundo `enter` se aprieta `j`/`k`, `+`, `?`, `esc` o `x`, la fila vuelve a `discard changes` sin tocar el archivo y la tecla hace lo suyo. Si git falla (`.git/index.lock`), la consola overlay muestra el error, el panel queda abierto, la fila ya está desarmada y el archivo sigue modificado. Sobre un untracked la confirmación lleva al error de git de `discardFile` (no borra el archivo); sobre un archivo solo-staged es un no-op silencioso.

Restricciones:

- `src/core/files.ts` y sus tests no se tocan: `discardFile(repo, path)` ya existe (t25).
- El panel no importa ni llama git: arma, desarma y reporta el id; `Detail.runAction` sigue siendo la única orquestación (guard `writing`, refresco, cierre del panel, `console.error`).
- Se arma por `danger: true` de la tabla `ACTIONS`, sin ids hardcodeados en `Panel`.
- El estado armado vive en `Panel` (`useState`); en `Detail` solo cambia la fila de `file-discard` en `FILE_OPERATIONS`.
- `file-discard` sigue visible en todos los grupos (7a).
- Sin teclas rápidas nuevas, sin UI nueva fuera del label armado (el prototipo `.pair/prototipes/ActionPanel.html` ya define el estado), sin red y sin input inline.
- El armado se desarma siempre al ejecutar: si git falla, reintentar pide dos `enter` otra vez.

Follow up:
Idea: A — confirmación en la misma fila del panel, en dos pasos: el estado armado vive en `Panel` (`useState` local), se arma con `enter` sobre cualquier acción `danger: true`, se desarma con cualquier tecla que no sea el segundo `enter`, y el segundo `enter` ejecuta la acción por el camino de siempre (`onAction` → `Detail.runAction`).

    // Panel
    [armedId, setArmedId] = useState<string | null>(null)
    labelDe(a) = a.id === armedId ? 'press enter to confirm' : a.label

    onKey(key):
      si search.mode === 'typing': (sin cambios: enter confirma la query)
      si armedId !== null && key.name !== 'return': setArmedId(null)   // desarma y sigue su curso
      si key.name === 'return':
        si !effective: return
        si effective.danger:
          si armedId === effective.id: setArmedId(null); onAction(effective.id)
          si no: setArmedId(effective.id)
          return
        onAction(effective.id)   // resto de acciones, como hoy
      ...resto de teclas, como hoy

    // src/ui/actions.ts
    FILE_OPERATIONS['file-discard'] = (repo, file) => discardFile(repo, file.path)

Decisiones:
- Estado de armado local al `Panel` (`useState` con el id armado): muere con el panel y no requiere plomería con `Detail`.
- Se arma por `danger: true` de `Action` (2a): data-driven, sin ids hardcodeados; si aparece otra destructiva ya pide confirmación.
- Cualquier tecla que no sea el segundo `enter` desarma y hace lo suyo (3a): regla única, imposible que quede armado de rebote; el `esc` de siempre sigue ganando.
- Armada, la fila reemplaza su label por `press enter to confirm` en `warning` y conserva su `desc`; el HintBar queda igual (6b).
- El armado se desarma siempre al ejecutar (5a): si git falla, reintentar pide dos `enter` otra vez.
- `file-discard` sigue visible en todos los grupos (7a): sobre untracked el error de git va a consola y sobre solo-staged es no-op silencioso.
- `file-discard` se despacha a `discardFile(repo, file.path)` por un adapter en `FILE_OPERATIONS`, espejo de `file-stage`/`file-unstage`, sin tocar `src/core/files.ts`.
- El prototipo `.pair/prototipes/ActionPanel.html` se actualizó con el estado armado interactivo (referencia visual de autoridad del label y el `warning`).
- Verificación visual, sin tests nuevos: la hoja no agrega lógica pura testeable y el suite no tiene tests de UI.

Pistas:
  - Armá el estado con `useState<string | null>(null)` y comparalo por `id`: `effective` ya es la acción bajo el cursor y `selected` puede ser `null` con fallback a la primera (por la idea A).
  - En el handler de `Panel`, el desarme va antes de todo lo demás (salvo el bloque de `search.mode === 'typing'`) y el armado antes de despachar `onAction`; así el segundo `enter` desarma y ejecuta en la misma tecla (por la decisión del desarme).
  - Pintá el label armado con el mismo `danger` que `ActionRow` ya mapea a `THEMES.warning`, y no toques el HintBar ni agregues tokens (por 6b).
  - Agregá la fila de `file-discard` en `FILE_OPERATIONS` (`src/ui/actions.ts`) importando `discardFile` de `core/files.ts`: `runAction` y `operationFor` ya orquestan guard, refresco, cierre y `console.error` (por t26 y t29).
  - Corré `bun run fmt` si tocás imports: `bun fmt` es el que ordena specifiers.

Verificación: visual — pasos numerados sobre un repo de prueba en /tmp con `bun dev`:
  1. `git init`, commit de `a.txt`, modificar `a.txt` sin stagear (`unstaged`). Abrir la app con ese repo visible y entrar al Detail.
  2. `p` → cursor sobre `discard changes` de `file` (label normal, en warning): `enter` → la fila pasa a `press enter to confirm` (warning), el HintBar sigue diciendo `run: enter`, y `a.txt` sigue modificado en disco y en `unstaged`.
  3. Desarmar: con la fila armada apretar `j`/`k`, `+`, `?` o `esc` → la fila vuelve a `discard changes` sin tocar el archivo (y la tecla hace lo suyo). `enter` (arma) + `x` → cierra sin tocar el archivo; `p` de nuevo → la fila aparece normal, no armada.
  4. Confirmar: `enter` (arma) + `enter` → el panel se cierra, `a.txt` vuelve al contenido del commit y `unstaged` desaparece del Detail y del panel.
  5. Búsqueda: `?` → tipear `discard` → `enter` confirma la query y NO arma ni ejecuta; `enter` en navegación arma la fila filtrada; `enter` ejecuta.
  6. Fallo: con `.git/index.lock` en el repo y `a.txt` modificado, `p` → `enter` + `enter` sobre `discard changes` → la consola overlay (`c`) muestra el error de git, el panel queda abierto con la fila desarmada (`discard changes`) y `a.txt` sigue modificado en `unstaged`. Cerrar con `x`.
  7. Untracked: con `nuevo.txt` sin trackear, cursor en su fila → `p` → `enter` + `enter` sobre `discard changes` → error de git a la consola, el archivo sigue en disco y en `untracked`, panel abierto.
  8. `bun run gate` pasa limpio.

### t32 — estandarizar la salida de errores de la app por la consola overlay

Enunciado:
Hoy los errores de la app salen de forma despareja: los cuatro `catch` de la UI (`App.enter`, `App.refresh`, `Detail.toggleStage`, `Detail.runAction`) hacen `console.error(error)` con el objeto `Error` (con stack); los mensajes de `src/core/files.ts` están en español (`git ... falló: ...`, `salida de git malformada`) mientras el resto de la app está en inglés; y `Config.loadConfig()` traga en silencio un JSON inválido o una forma inválida y cae a defaults sin avisar. Esta hoja unifica la salida: todos los errores visibles van a la consola overlay (`c`) como el mensaje completo y limpio (`error.message.trim()` si es `Error`, `String(error)` si no), sin objeto, stack, prefijo ni contexto; los mensajes de git pasan a inglés (`git <args> failed: <stderr>` y `malformed git output`); y los errores de carga de config se reportan en la misma consola aunque `loadConfig()` corra antes de que exista el renderer.

Ejemplo: con `.git/index.lock` en el repo, `enter` sobre `stage all` falla y `c` muestra `git add -u failed: fatal: Unable to create '.../index.lock': File exists.` en una línea limpia (antes: el objeto `Error` con stack y `falló`). Con un `config.json` que contiene `{`, la app arranca con defaults y `c` muestra `invalid config file <path>: <mensaje del parser>`; con `{"roots": "no"}` muestra `invalid config shape <path>`.

Restricciones:

- Nada nuevo se dibuja en la UI: la consola overlay sigue igual y se abre con `c`; sin auto-show ni cambios de hints.
- `Discovery.walk` sigue ignorando directorios ilegibles sin loguear; archivo de config ausente = defaults silenciosos.
- `Config` no loguea por sí mismo: solo acumula y expone; el renderer ya existe cuando se emiten sus errores.
- Los mensajes visibles al usuario quedan en inglés; `core` sigue lanzando `Error`.
- Sin helper compartido de log: el formateo se repite en los cuatro `catch`.

Follow up:
Idea: B — sin helper, cada `catch` de la UI loguea el mensaje; `Config` acumula sus errores en un array privado con getter `errors`; `index.tsx` los emite después de `createCliRenderer`; los mensajes de `core/files.ts` pasan a inglés.

    // core/files.ts
    Error: `git <args> failed: <stderr>`  y  `malformed git output`

    // core/config.ts
    private _errors: string[]
    get errors(): readonly string[]
    loadConfig():
      _errors = []
      si el JSON no parsea: push(`invalid config file <path>: <mensaje del parser>`), defaults
      si la forma es inválida: push(`invalid config shape <path>`), defaults
      si el archivo no existe: defaults sin error

    // UI: los 4 catch
    console.error(error instanceof Error ? error.message.trim() : String(error))

    // index.tsx
    renderer = await createCliRenderer(...)
    for (e of config.errors) console.error(e)
    createRoot(renderer).render(...)

Decisiones:
- Sin helper compartido: el formateo es una línea y no justifica una capa nueva.
- Formato único: `error.message.trim()` completo (comando + stderr, multilínea permitida) y `String(error)` si no es `Error`; sin prefijo, stack ni contexto.
- Alcance: los 4 `catch` de la UI (`App.enter`, `App.refresh`, `Detail.toggleStage`, `Detail.runAction`); `core` y `Discovery` no loguean.
- `Discovery.walk` sigue tragando errores de lectura; config ausente no es error.
- Mensajes de `src/core/files.ts` a inglés (`git <args> failed: <stderr>`, `malformed git output`); actualizar los regex de los tests y el helper de tests.
- `Config` con array privado y getter `get errors(): readonly string[]`; `loadConfig()` lo resetea en cada llamada.
- JSON inválido: `invalid config file <path>: <mensaje del parser>`; forma inválida: `invalid config shape <path>`.
- `src/index.tsx` loguea `config.errors` con `console.error` después de `createCliRenderer` y antes de `createRoot(...).render(...)`: así entran al buffer de la consola overlay.
- Sin auto-show: los errores quedan en el buffer hasta cerrar la app.

Pistas:
  - En `src/ui/pages/Detail.tsx` hay dos `catch` (`toggleStage`, `runAction`) y en `src/ui/App.tsx` otros dos (`enter`, `refresh`): mismo reemplazo en los cuatro (por la idea).
  - `Config` cae a defaults en silencio en dos lugares: el `catch` de `file.json()` y el `else` de `isValidConfig`; ahí van los dos `push` (por las decisiones de texto).
  - En `src/index.tsx` el orden ya es `loadConfig` → `discovery` → `createCliRenderer`: emití `config.errors` apenas creás el renderer, antes de `createRoot(...).render(...)` (por el timing).
  - Buscá `falló` en `src/core/files.ts`, `tests/core/*.test.ts` y `tests/helpers/repo.ts` para no dejar ninguna cadena vieja (por la decisión de inglés).
  - Corré `bun run fmt` si tocás imports (por las convenciones del proyecto).

Verificación: código + visual — `bun test` y `bun run gate`; y pasos con `bun dev` y la consola overlay (`c`) sobre fixtures en /tmp:
  - código:
    - `await new Config(path).loadConfig()` con `path` conteniendo `{`: devuelve defaults (`roots: [homedir()]`, `ignore` defaults) y `config.errors` tiene 1 elemento que empieza con `invalid config file ${path}: ` con detalle no vacío.
    - `await new Config(path).loadConfig()` con `{"roots": "no"}`: devuelve defaults y `config.errors` es `['invalid config shape ${path}']`.
    - `await new Config(missing).loadConfig()` y con un archivo válido: `config.errors` es `[]`.
    - Mismo path dos veces (inválido → válido): `config.errors` queda `[]` en la segunda llamada (se resetea).
    - Regresión (existente, solo actualizar regex `falló` → `failed`): fallos de `stageAllUnstaged`, `stageAllUntracked`, `unstageAll` y `discardFile` rechazan con `git ... failed: <stderr>`.
  - visual:
    1. Fallo de git: repo en `/tmp` con `git init`, commit de `a.txt`, `a.txt` modificado y `.git/index.lock` presente. Abrir `bun dev` con ese repo visible en el Listing, `enter` → Detail, `p` → panel, `enter` sobre `stage all` de `unstaged` → el panel queda abierto. `c` → la consola muestra `git add -u failed: fatal: Unable to create '.../index.lock': File exists.` limpio, sin stack ni `falló`.
    2. JSON inválido: `HOME=/tmp/gs-home bun dev` con `/tmp/gs-home/.config/git-station/config.json` conteniendo `{` → arranca con defaults y `c` muestra `invalid config file /tmp/gs-home/.config/git-station/config.json: <mensaje del parser>`.
    3. Forma inválida: mismo archivo con `{"roots": "no"}` → `c` muestra `invalid config shape /tmp/gs-home/.config/git-station/config.json`.
    4. Config ausente y config válida: sin archivo, `c` no muestra error de config; con `{"roots": ["/tmp"]}` tampoco.
    5. `bun test` y `bun run gate` pasan limpios.
