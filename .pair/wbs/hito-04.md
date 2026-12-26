## Hito 4 — ActionPanel ejecuta las acciones locales

**Por qué este hito ahora:** el cascarón del panel ya abre, navega, busca y togglea descripciones, pero `enter` no hace nada. Sin red y sin input inline, este hito deja el flujo Detail ↔ Panel operativo de punta a punta y es el primer write real del panel.

**Qué NO entra:** commit in-app (input inline del panel), fetch/pull/push (red), la confirmación de salida y cualquier acción de `03-fuera-de-v1.md`. Todo es git local contra el repo abierto.

**Contexto mínimo:** PRD `02-alcance-v1.md` (tabla de acciones, destructivas), `04-requerimientos.md` (confirmación explícita obligatoria, nunca red por iniciativa propia), `05-criterios-aceptacion.md` (punto 2).

### Hojas

- [x] t24 — operaciones git de stage/unstage (all y por archivo) con tests
- [x] t25 — operación git de discard de archivo con tests
- [ ] t26 — enter ejecuta stage all del grupo unstaged y refresca el estado del repo
- [ ] t27 — enter ejecuta stage all del grupo untracked y refresca el estado del repo
- [ ] t28 — enter ejecuta unstage all y refresca el estado del repo
- [ ] t29 — enter ejecuta stage/unstage del archivo del cursor y refresca el estado del repo
- [ ] t30 — discard pide confirmación explícita antes de tocar el archivo
- [ ] t31 — refresh status re-lee los grupos del repo abierto
- [ ] t32 — mostrar el error de git en el panel cuando una acción falla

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
