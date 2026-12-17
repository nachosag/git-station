## Hito 2 — Detail: ver y stagear los archivos del repo

**Por qué este hito ahora:** el producto real es el Detail (01-vision). Con el Listing parado en el hito 1, acá se cierra el primer tramo del flujo: enter entra, se ve qué cambió por grupo, se stagea y se vuelve. Es también el primer git de escritura (stage/unstage) y la primera navegación entre pantallas.

**Qué NO entra:** ActionPanel, `p` (no existe a dónde entrar todavía; se cablea en el hito del ActionPanel), commit, discard changes, fetch/pull/push, diff de contenido por archivo. Todo stage/unstage es el único write; el resto sigue siendo lectura local.

**Contexto mínimo:** PRD `02-alcance-v1.md` (Detail), `04-requerimientos.md` (detached HEAD, tokens, hints `acción: tecla`), `06-restricciones.md` (stack). Referencia visual: `prototipes/Detail.html`.

### Hojas

- [x] t10 — enter del Listing abre el Detail del repo seleccionado
- [x] t11 — lectura de archivos por grupo: staged, unstaged, untracked
- [x] t12 — render del Detail: meta branch → upstream, path y grupos con título y contador
- [x] t13 — cursor único que cruza los grupos con wrap
- [ ] t14 — space hace stage/unstage según el grupo del cursor y refresca el estado
- [ ] t15 — esc vuelve al Listing sin perder la selección

## Plan

### t10

Verificación: al presionar enter con el search inactivo se ve el stub del Detail mostrando el path del repo seleccionado

Enfoque elegido: aprender (se mantiene). Se gana el contexto de por qué las cosas fallan; se pierde calidad inmediata y se bancan los refactors cuando toquen.

Decisión del humano: el Detail es una página nueva, hermana del Listing, no un hijo suyo. Por eso el cambio de página vive en App y no dentro de Listing. El repo que se abre es el argumento de la página Detail, no estado del Listing.

Estado: App guarda el repo abierto con `useState<RepoRow | null>` y la página con `useState<View>`, donde `View = 'listing' | 'detail'`. Un mapa `pages` arma el render: `listing` renderiza `<Listing>` con `onEnter={{ setPage, setRepo }}`; `detail` renderiza `<Detail repo={repo}>`. El repo y la página se setean en el mismo `enter`.

Listing recibe `onEnter: { setPage, setRepo }`. En su handler de teclado, `enter` (tecla `return`) en modo `navigation` con `filtered[selected]` definido llama a `setRepo(filtered[selected])` y `setPage('detail')`. El `enter` del modo `typing` sigue confirmando la query (t08). El repo no se guarda en Listing: se toma de `filtered[selected]` en el instante del enter.

Detail queda como está: stub que recibe `repo` y muestra sus datos. Sin teclado a propósito: hasta t15 no hay vuelta, y la única salida es matar el proceso.

Casos borde:

- Search inactivo: `enter` abre. Search activo (`typing`): `enter` confirma la query y no abre.
- Con la lista filtrada vacía, `filtered[selected]` es `undefined` (`noUncheckedIndexedAccess`): `enter` no hace nada.
- Detached HEAD o ahead/behind en `null`: el stub muestra lo que haya sin caerse.

Costo diferido a t15: al abrir el Detail, Listing se desmonta y `selected` y `query` se reinician. Se acepta: t15 resuelve la vuelta y, si hace falta, sube la selección a App (el estado que debe sobrevivir a un desmonte vive en el componente que no se desmonta).

Fronteras: se toca `src/ui/App.tsx` (estado `repo` y `page`, tipo `View`, mapa de render, callback `onEnter`) y `src/ui/pages/Listing.tsx` (prop `onEnter` y el `enter`). `src/ui/pages/Detail.tsx` ya existe y no se toca. Fuera: Table, status, config.

Herramientas: ninguna nueva; `useState` y `useKeyboard` ya están en uso.

### t11 — lectura de archivos por grupo: staged, unstaged, untracked

Idea: tres comandos dedicados (git diff --cached, git diff, git ls-files --others --exclude-standard) parseados con -z a un objeto de tres listas de { path, mark, oldPath }.
Motivo: prefiere la idea B por sencillez.
Decisiones:
- Tres listas en vez de una plana: el grupo es la lista y t13 aplana al armar el cursor.
- Parseo con -z porque sin -z git escuotea y escapa en octal los paths con acentos, y de-quotear es trabajo extra.
- Rename: readFiles devuelve oldPath y el render de t12 compone viejo -> nuevo; mark es la primera letra de R100.
- status.ts no se toca: readFiles es independiente de readStatus aunque eso sume procesos.
- Fixture armado con gitOk; helper nuevo solo cuando haya una segunda hoja que lo use.
Verificación: código — bun test files sale 0:
  un archivo staged, uno unstaged y uno untracked caen cada uno en su lista, con la marca que da git
  un archivo con cambios en el índice y en el worktree aparece en las dos listas a la vez
  un rename llega con sus dos paths y un path con espacios y acentos llega intacto
  repo limpio devuelve las tres listas vacías

### t12 — render del Detail: meta branch → upstream, path y grupos con título y contador

Idea: tres secciones inline en un solo Detail.tsx — meta arriba y las tres listas de readFiles renderizadas con .map directo en el JSX, sin componentes nuevos (si al escribirlo queda muy largo, se extrae un Group a criterio del momento).
Motivo: eligió la A por sencillez; t12 es render estático y no necesita piezas que t13/t14 todavía no enseñaron a usar.
Desvío: se extrajo `Group` (previsto por la idea), más `HintBar` como componente compartido con Listing y la carga de `readFiles` antes del enter (`onEnter` async en App). El segundo uso real de la línea de hints justificó el componente compartido y la carga previa evita renderizar con datos a medio llegar; la verificación no cambia.
Decisiones:
- Grupo sin archivos no se renderiza: mostrar `grupo (0)` es ruido en un repo tranquilo.
- Path abreviado con ~ cuando vive bajo $HOME, como el prototipo (`~/vaults/college`).
- Meta izquierda sin upstream muestra `branch` solo, y `detached` en detached HEAD; el prototipo no cubre el caso.
- La meta derecha `↑ n / ↓ n` entra en t12: el dato ya viaja en repo.status y el prototipo la tiene.
- La línea de hints entra en t12 como estática, aunque los hints de move y back mentir hasta t13/t15; completa el marco visual del panel.
- Rename se compone `viejo → nuevo` en la fila (decisión de t11).
Verificación: visual — correr bun dev, entrar con enter a un repo con los tres grupos poblados y comparar contra prototipes/Detail.html:
  1. la meta muestra `branch → upstream`, el path con ~ y los tres grupos con título, contador y marks alineados igual que el prototipo
  2. en un repo sin untracked, el grupo untracked no aparece (y lo mismo con los otros dos)
  3. un rename se ve como `viejo → nuevo` y el repo limpio no muestra ningún grupo
  4. un repo en detached HEAD no se cuelga y muestra su meta

### t13 — cursor único que cruza los grupos con wrap

Enunciado:
El Detail muestra hasta tres grupos de archivos (staged, unstaged, untracked) y hoy no tiene cursor: no tiene teclado ni fila resaltada. Hace falta un único cursor que recorra todos los archivos como si fueran una sola lista, cruzando de un grupo al otro sin salto, con wrap en los extremos.

Ejemplo: staged tiene A y B; unstaged tiene C; untracked tiene D y E. La lista es [A, B, C, D, E]. Con el cursor en E, bajar lleva a A; con el cursor en A, subir lleva a E. Desde B, bajar lleva a C, que está en otro grupo.

Restricciones:

- Teclas `j`/`k` y flechas, igual que el Listing.
- Repo sin archivos: no hay cursor y las teclas no hacen nada.
- Un mismo path puede estar en dos grupos a la vez: para el cursor son dos filas distintas.
- Fuera de esta hoja: `space` (t14), `esc` (t15).
- La línea de hints del Detail se saca en esta hoja: sus hints (`space`, `p`, `g`, `esc`, `q`) todavía no hacen nada.

Follow up:
Idea: A, índice plano. Los grupos se aplanan en una sola lista donde cada fila recuerda su grupo, y el cursor es la posición en esa lista, como en el Listing.

    filas = grupos con archivos, aplanados; cada fila guarda su grupo y su archivo
    cursor = posición en filas (de 0 a filas.length - 1)
    bajar: cursor = (cursor + 1) % filas.length
    subir: cursor = (cursor - 1 + filas.length) % filas.length
    una fila está seleccionada cuando su posición == cursor

Decisiones:
- Índice plano con prioridad en que se entienda: si el refresco de t14 mueve archivos de grupo y desubica el índice, se refactoriza en t14.
- Repo sin archivos: sin cursor y teclas sin efecto, igual que el Listing con la lista vacía.
- Al abrir, el cursor arranca en el primer archivo, como el prototipo.
- El scroll sigue al cursor como en el Listing, con un `id` que junta grupo y path para que un path repetido no choque.

Verificación: visual — correr `bun dev`, entrar con enter a un repo con archivos en los tres grupos y comparar contra `prototipes/Detail.html`:
  1. al abrir, solo la primera fila de staged está resaltada
  2. bajar con `↓` y con `j` pasa de la última fila de staged a la primera de unstaged, y de unstaged a untracked, sin saltearse filas
  3. con el cursor en la última fila, bajar vuelve a la primera; con el cursor en la primera, subir va a la última
  4. no hay línea de hints abajo del Detail
  5. en un repo con más archivos de los que entran en pantalla, bajar hasta el final hace scroll y la fila resaltada queda a la vista
  6. en un repo sin archivos no hay nada resaltado y las flechas no hacen nada ni tiran error
