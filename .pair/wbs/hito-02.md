## Hito 2 — Detail: ver y stagear los archivos del repo

**Por qué este hito ahora:** el producto real es el Detail (01-vision). Con el Listing parado en el hito 1, acá se cierra el primer tramo del flujo: enter entra, se ve qué cambió por grupo, se stagea y se vuelve. Es también el primer git de escritura (stage/unstage) y la primera navegación entre pantallas.

**Qué NO entra:** ActionPanel, `p` (no existe a dónde entrar todavía; se cablea en el hito del ActionPanel), commit, discard changes, fetch/pull/push, diff de contenido por archivo. Todo stage/unstage es el único write; el resto sigue siendo lectura local.

**Contexto mínimo:** PRD `02-alcance-v1.md` (Detail), `04-requerimientos.md` (detached HEAD, tokens, hints `acción: tecla`), `06-restricciones.md` (stack). Referencia visual: `prototipes/Detail.html`.

### Hojas

- [x] t10 — enter del Listing abre el Detail del repo seleccionado
- [x] t11 — lectura de archivos por grupo: staged, unstaged, untracked
- [x] t12 — render del Detail: meta branch → upstream, path y grupos con título y contador
- [x] t13 — cursor único que cruza los grupos con wrap
- [x] t14 — space hace stage/unstage según el grupo del cursor y refresca el estado
- [x] t15 — esc vuelve al Listing sin perder la selección
- [x] t16 — toggle del console overlay con una tecla y su hint en la HintBar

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

### t14 — space hace stage/unstage según el grupo del cursor y refresca el estado

Enunciado:
El Detail ya muestra los grupos (staged, unstaged, untracked) y tiene un cursor que los cruza, pero `space` no hace nada. Hace falta que `space` stagee o destagee el archivo bajo el cursor según el grupo al que pertenece la fila, y que el Detail vuelva a mostrar el estado real del repo después del write.

Ejemplo: en unstaged hay `b.txt` modificado; con el cursor sobre esa fila, `space` la stagea y al refrescar la fila aparece en staged (quizás con otra marca) y deja de estar en unstaged. Si el cursor está sobre una fila de staged, `space` la destagea y la fila vuelve a unstaged o untracked según corresponda. Si está sobre untracked, `space` la stagea.

Restricciones:

- `space` es el único write de la app en este hito: no hay commit, ni discard, ni stage all.
- Un path puede estar en dos grupos a la vez (staged y unstaged): la acción depende del grupo de la fila del cursor, no solo del path.
- Repo sin archivos: `space` no hace nada ni tira error.
- Paths con espacios y acentos tienen que sobrevivir al comando.
- Detached HEAD tiene que funcionar igual que una rama normal.
- Fuera de esta hoja: `esc` (t15), `p` y el ActionPanel.
- La línea de hints del Detail está en el código con el texto fijo `unstage: space`; el prototipo la adapta por grupo (`unstage` sobre staged, `stage` sobre el resto).

Follow up:
Idea: B — la escritura vive en `src/core/files.ts` como función que usa `runGit` y se testea con fixture de git; el Detail la llama en el handler de `space` y pide el refresco a App.
Decisiones:
- Destagear con `git restore --staged -- <paths>`: es el comando explícito para sacar del índice.
- Rename staged: al destagear se pasan los dos paths (oldPath y path) para deshacer el rename completo.
- El refresco lo hace App: Detail recibe `onRefresh: () => Promise<void>` que relee readFiles y setea files.
- El hint de space se adapta por grupo del cursor (`unstage` en staged, `stage` en el resto), como el prototipo.
- El cursor sigue al archivo tras el refresco: se busca su path en las filas nuevas (si está en dos grupos, el primero donde aparezca) y si no aparece se clampa el índice anterior.
- `space` ignorado mientras hay un write en vuelo: evita writes y refrescos apilados.
- Si el write falla: no se refresca y se loguea con `console.error(error)`, que OpenTUI captura en su console overlay oculto (no mancha la pantalla).
- Unborn HEAD (repo sin commits) no se maneja aparte: destagear ahí falla y se loguea como cualquier error; `space` sobre staged no hace nada.

Verificación: código + visual — tests de la escritura con fixture y una pasada a mano por la TUI
  código (bun test files):
    - stagear un archivo de unstaged lo saca de unstaged y lo pone en staged
    - destagear un archivo de staged lo devuelve a unstaged; si era nuevo (marca A) vuelve a untracked
    - destagear un rename staged (con oldPath) lo devuelve entero a unstaged
    - un path con espacios y acentos se stagea y se destagea sin romperse
    - el fallo de git se propaga como error y no deja el estado a medias
  visual (bun dev, entrar a un repo con los tres grupos y comparar con prototipes/Detail.html):
    1. space sobre una fila de unstaged la mueve a staged y cambian los dos contadores
    2. space sobre una fila de staged la destagea y la fila vuelve a unstaged (o a untracked si era nueva)
    3. el cursor se queda sobre el mismo archivo después de cada space
    4. el hint de space dice `unstage` sobre staged y `stage` sobre el resto
    5. en un repo sin archivos, space no hace nada ni tira error

### t15 — esc vuelve al Listing sin perder la selección

Enunciado:
El Detail ya se abre con `enter` y deja stagear archivos, pero no tiene vuelta: una vez adentro, la única salida es matar el proceso. `esc` tiene que volver al Listing, y el Listing tiene que reencontrarse tal como se lo dejó: la misma fila resaltada sobre el mismo repo que se abrió y la búsqueda todavía aplicada, con su texto en el campo.

Ejemplo: en el Listing, con la búsqueda `git` escrita, el cursor está en el segundo resultado y esa fila es `mi-app`; se aprieta `enter` y se abre el Detail de `mi-app`. Al apretar `esc` en el Detail, se vuelve al Listing con el filtro `git` todavía puesto, la lista filtrada y el cursor sobre `mi-app`.

Restricciones:

- El Listing vuelve en modo navegación: en el Listing la búsqueda se confirma con `enter` antes de abrir el Detail, así que al volver no hay campo de texto recibiendo teclas.
- `esc` en el Listing sigue haciendo lo suyo (limpia la búsqueda y sale de `typing`), sin cambios.
- Si no había búsqueda escrita, el Listing vuelve con la lista completa y la fila del repo abierto resaltada.
- El scroll no se guarda aparte: al volver, la fila resaltada queda a la vista.
- Fuera de esta hoja: `p` y el ActionPanel, `q` y el resto de las teclas del Detail.

Follow up:
Idea: A — el estado que tiene que sobrevivir al desmonte sube a `App`, que es el componente que no se desmonta; `Listing` pasa a recibir la selección y la búsqueda como props y deja de ser dueño de ese estado.
Decisiones:
- La selección se guarda en App como índice (`selected`), no como path: la query se conserva, así que la lista filtrada al volver es la misma y el índice sigue apuntando al mismo repo.
- `mode` no sube a App: al entrar al Detail el Listing ya estaba en modo navegación, y al volver arranca en navegación.
- La query sube a App junto con la selección: el Listing vuelve con el filtro aplicado y el texto en el campo.
- El handler de `esc` vive en Detail y llama a un `onBack` que App usa para volver a `listing`: mismo patrón que onEnter/onRefresh y la tecla vive con la pantalla.
- `esc` se ignora mientras hay un write en vuelo: evita volver a mitad del refresco de stage/unstage.

Verificación: visual — correr `bun dev`, entrar y volver entre Listing y Detail:
  1. en el Listing escribir `?` y filtrar (ej. `git`), mover el cursor hasta un repo y apretar `enter`: se abre su Detail; apretar `esc` y volver: el campo sigue con el texto, la lista sigue filtrada y la fila resaltada es la del mismo repo
  2. desde esa vuelta, `enter` abre otra vez el Detail del mismo repo
  3. sin búsqueda (o después de limpiarla con `esc` en el Listing), entrar a un repo y volver con `esc`: la lista está completa y la fila del repo abierto es la resaltada
  4. `esc` en el Listing con búsqueda activa sigue limpiando el filtro y saliendo de `typing`, como antes
  5. en el Detail, `space` sobre un archivo y `esc` enseguida: ese `esc` no vuelve todavía; cuando el archivo ya se movió de grupo, `esc` vuelve al Listing sin error

### t16 — toggle del console overlay con una tecla y su hint en la HintBar

Enunciado:
En Listing (modo navegación) y en Detail, `c` abre el console overlay de OpenTUI y `c` lo vuelve a cerrar, devolviendo la pantalla a la normalidad. El overlay es el mismo que ya captura los `console.error` de App y Detail. Mientras el overlay está visible, la pantalla de abajo no responde a ninguna tecla salvo `c`: `j`/`k`, `space`, `esc`, `q`, `?` y `enter` quedan inertes. En Listing en modo `typing`, la `c` escribe en el campo de búsqueda y no toca el overlay. Las dos HintBar muestran el hint `console: c` antes de `quit`.

Ejemplo: en Listing en navegación se aprieta `c` y aparece el overlay abajo con los logs capturados; `j` y `enter` no mueven la selección ni abren Detail; `c` lo oculta y el Listing vuelve a responder. Si con el overlay abierto se apretó `esc` (que desenfoca el overlay pero no lo oculta), la pantalla sigue inerte y una `c` lo oculta y vuelve al modo normal.

Restricciones:

- Fuera de esta hoja: ActionPanel, `p` y cualquier otra tecla.
- El `q` de Listing y Detail sigue cerrando la app cuando el overlay no está visible.
- El hint va en las dos HintBar, con el formato `acción: tecla` del PRD.

Follow up:
Idea: la tecla vive en cada pantalla con su `useKeyboard` existente, no en App; cada handler chequea `renderer.console.visible` y llama a `hide()` o `show()` según corresponda, y el hint `console: c` se suma a la lista `hints` de Listing y de Detail (antes de `quit`).

    en el useKeyboard de la pantalla:
      si key.name == 'c' y (en Listing: mode == 'navigation'):
        si renderer.console.visible: renderer.console.hide()
        si no: renderer.console.show()
        return
      si renderer.console.visible: return   // el overlay es dueño del teclado

    HintBar: sumar { action: 'console', key: 'c' } antes de { action: 'quit', key: 'q' }

Decisiones:
- La tecla vive en cada pantalla y no en App: sigue el patrón de las teclas actuales y cada pantalla ya tiene `useKeyboard`.
- `hide()`/`show()` según `renderer.console.visible` en vez de `renderer.console.toggle()`: tras un `esc` el overlay queda visible y desenfocado y `toggle()` re-enfocaría; así `c` siempre cierra y vuelve al modo normal.
- Guard por `renderer.console.visible` en las dos pantallas: el console no frena la propagación de teclas, así que sin el guard `space`, `q`, `esc` y `j`/`k` actuarían debajo del overlay.
- En Listing la `c` solo togglea en modo `navigation`: en `typing` la `c` se escribe en la búsqueda y el overlay no se abre.
- Hint `console: c` antes de `quit` en las dos HintBar: `quit` cierra la línea y el orden queda parejo.

Verificación: visual — correr `bun dev` y probar las dos pantallas:
  1. en Listing en navegación, la HintBar muestra `console: c` antes de `quit`; apretar `c` abre el overlay abajo (30% de la terminal) con los logs capturados
  2. con el overlay abierto, `j`/`k`, `enter` y `q` no mueven la selección, no abren Detail ni cierran la app; `c` oculta el overlay y Listing vuelve a responder
  3. en Listing, `?` y escribir una query con `c` (ej. `config`): la `c` aparece en el campo y el overlay no se abre; `esc` sale de `typing`
  4. entrar a un repo: la HintBar del Detail muestra `console: c` antes de `quit`; `c` abre el overlay; `space` y `esc` no stagean ni vuelven al Listing; `esc` desenfoca el overlay y la pantalla sigue inerte; `c` oculta el overlay y Detail vuelve a responder (`space` stagea, `esc` vuelve)
  5. tras cerrar con `c` en cualquiera de las dos pantallas, las teclas normales (incluida `q`) vuelven a funcionar
