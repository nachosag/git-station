## Hito 3 — ActionPanel: abrirlo y navegarlo

**Por qué este hito primero:** el ActionPanel es la tercera y última pantalla del flujo (Listing → Detail → ActionPanel) y la única pieza de UI sin construir. Separar el cascarón (abrir, dibujar, navegar, buscar, cerrar) de las acciones que ejecuta mantiene las hojas chicas y deja que cada acción de git entre en su propio hito con su verificación real.

**Qué NO entra:** ejecutar acciones (stage all, unstage all, refresh status, stage/unstage de archivo): en este hito las filas se dibujan y navegan, pero `enter` todavía no ejecuta nada. Acciones de red (fetch/pull/push), destructivas con confirmación (discard) y commit in-app quedan para los hitos siguientes. Tampoco se dibujan las acciones de `03-fuera-de-v1.md` (open in editor, terminal, copy path/url, open on remote).

**Contexto mínimo:** PRD `02-alcance-v1.md` (ActionPanel recortado, tabla de 9 acciones), `04-requerimientos.md` (el panel abierto es dueño del teclado, search estándar, hints `acción: tecla`), `03-fuera-de-v1.md`. Referencia visual: `prototipes/ActionPanel.html`.

### Hojas

- [x] t17 — abrir el ActionPanel con p desde el Detail
- [x] t18 — dibujar el ActionPanel flotante con categorías, acciones, teclas rápidas e hints como el prototipo
- [x] t19 — mover el cursor del panel sobre las acciones visibles con wrap y scroll al seleccionado
- [x] t22 — buscar acciones con ?: filtra en vivo, esc limpia y sale, enter confirma
- [x] t23 — alternar las descripciones de las acciones con +

## Plan

### t17 — abrir el ActionPanel con p desde el Detail

Enunciado:
El Detail muestra en su HintBar el hint `panel: p`, pero hoy `p` no hace nada. Hace falta que `p` abra el ActionPanel: una caja flotante centrada encima del Detail, con un cartel de relleno (el dibujo real de categorías, acciones y teclas es t18) y una HintBar mínima abajo con `close: esc`. Mientras el panel está abierto, el Detail deja de responder teclas y `esc` cierra el panel, devolviendo el Detail tal como estaba: mismo cursor, mismo scroll, mismos archivos.

Ejemplo: en el Detail, con el cursor en la segunda fila de unstaged, apretar `p` muestra la caja centrada; apretar `j`, `space`, `q` o `p` no mueve el cursor del Detail, no stagea, no sale de la app ni hace nada; `esc` cierra la caja y el cursor sigue en la segunda fila de unstaged. Si el repo no tiene archivos, `p` igual abre el panel, porque el panel también tiene acciones de repo.

Restricciones:

- El ActionPanel es un componente propio con estado propio en `src/ui/pages/Panel.tsx` (componente `Panel`); el estado de abierto vive en el `Detail` (`useState`), `App` no participa.
- El panel flota encima del Detail sin desmontarlo ni reemplazarlo: el Detail conserva su cursor y su scroll.
- `p` ignorado mientras hay un write en vuelo (`writing.current`), igual que `esc`.
- `c` sigue toggleando el console overlay como en t16, también con el panel abierto; con el overlay visible, ninguna tecla del panel ni del Detail actúa salvo `c`.
- Fuera de esta hoja: el dibujo real del panel (t18), su cursor y scroll (t19), la búsqueda (t22) y las descripciones (t23); `enter` no ejecuta acciones en este hito.

Follow up:
Idea: B — el estado de abierto vive en `Detail` (`useState`) y el Detail renderiza el ActionPanel superpuesto a su propia caja con `position='absolute'`, sin desmontarse; el ActionPanel tiene su `useKeyboard` propio con el guard del console y el cierre de `esc` adentro; Detail se guarda con un `if (open) return` después del toggle de `c`.

    // Detail
    open = useState(false)
    useKeyboard (orden):
      si key es c: toggle console; return
      si renderer.console.visible: return
      si open: return
      si esc: onBack(); return
      si q: destroy(); return
      si p: si not writing.current: setOpen(true); return
      // resto igual que hoy (lista vacía, j/k, space)
    JSX:
      <box root> ...detail... </box>
      si open: <ActionPanel renderer onClose={() => setOpen(false)} />  // absolute, flota encima

    // ActionPanel.useKeyboard
      si renderer.console.visible: return
      si esc: onClose(); return
      // el resto de las teclas todavía no hace nada (t18-t23)

Decisiones:
- `open` vive en Detail: el panel solo existe mientras el Detail está montado, así que `App` no necesita enterarse; el Detail conserva cursor y scroll porque nunca se desmonta ni se reemplaza.
- El ActionPanel se renderiza desde Detail como caja `position='absolute'` (con `zIndex`) para superponerse encima en la columna flex, no apilarse debajo del contenido.
- `esc` del panel vive en el `useKeyboard` del ActionPanel y llama a `onClose`; Detail se guarda con `if (open) return` después del `c` del console overlay.
- El guard del console overlay gana: con el overlay visible, panel y Detail no responden.
- `p` se atiende antes del guard de lista vacía: el panel tiene acciones de repo aunque no haya archivos.
- Nota: t18 cambia la tecla de cierre del panel de `esc` a `x` (ver plan de t18).
- `p` ignorado mientras hay un write en vuelo, igual que `esc`.
- `p` con el panel abierto no hace nada: Detail ya está mudo.
- El placeholder es un cartel centrado más la HintBar mínima `close: esc`; t18 la reemplaza.
- Desvío: el archivo y el componente se llaman `Panel` (no `ActionPanel`) y el cartel de relleno dice `skill Issue`; decisión del humano, se mantienen.
- Desvío: `Metadata` y sus `format*` se extraen a `src/ui/components/Metadata.tsx` para que `Detail.tsx` pase el límite `max-lines` (300) del lint.
- t21 (cerrar con esc) se saca de la WBS: esta hoja cubre abrir y cerrar.

Verificación: visual — correr `bun dev`, entrar con enter a un repo del Listing y probar:
  1. en el Detail la HintBar muestra `panel: p`; apretar `p` y aparece centrada una caja flotante con un cartel de relleno y la HintBar mínima `close: esc`, con el Detail visible detrás
  2. con el panel abierto, `j`/`k`, `space`, `q` y `p` no hacen nada: el cursor del Detail no se mueve, no hay stage y la app no se cierra
  3. `esc` cierra el panel y vuelve al Detail con el cursor en la misma fila y el scroll igual que antes de abrirlo
  4. con el panel abierto, `c` sigue abriendo y cerrando el console overlay; con el overlay visible, `p` y `esc` no hacen nada
  5. en un repo sin archivos, `p` igual abre el panel

### t18 — dibujar el ActionPanel flotante con categorías, acciones, teclas rápidas e hints como el prototipo

Enunciado:
El ActionPanel sigue mostrando el cartel de relleno de t17: hace falta que dibuje el panel real del prototipo dentro de la caja flotante que ya existe, sin ejecutar ninguna acción todavía. Se ven categorías (staged, unstaged, untracked, repo y la del archivo bajo el cursor del Detail), cada una con sus acciones según la tabla recortada de v1: label a la izquierda, tecla rápida a la derecha cuando existe, destructivas en color warning, la banda de búsqueda arriba (inactiva) y la HintBar del panel abajo. El dibujo sigue al prototipo ya: los 5 hints (`move: ↑↓`, `search: ?`, `describe: +`, `run: enter`, `close: x`), aunque las teclas de las acciones, la navegación, la búsqueda, las descripciones y `enter` todavía no hagan nada. El cierre del panel es con `x`. Solo se dibujan las categorías con acciones aplicables: las de archivos aparecen si su grupo tiene entradas, y `file:` aparece solo si hay un archivo bajo el cursor. El resto de lo que muestra el prototipo (open in editor, open terminal here, copy path, copy remote url, open on remote, discard de unstaged/untracked) no va. El panel todavía no tiene cursor ni scroll propios (t19), no busca (t22) ni muestra descripciones (t23); `enter` no ejecuta nada.

Ejemplo: en un repo con un archivo en unstaged y otro en untracked, con el cursor en el de unstaged, se ven `unstaged` con `stage all` (`s`), `untracked` con `stage all`, `repo` con `fetch` (`f`), `pull` (`p`), `push` (`P`) y `refresh status`, y `file: <path>` con `stage/unstage` y `discard changes` en warning; en un repo limpio solo se ve `repo`.

Restricciones:

- La caja flotante, el scrim y el guard del console overlay siguen como en t17; el cierre pasa de `esc` a `x`.
- La banda de búsqueda y la HintBar son los componentes compartidos con el Listing (`Band` y `HintBar`), no dibujos duplicados.
- `Panel` no repite la cuenta de `rows` del Detail: recibe el contexto ya resuelto (archivo y grupo de la fila seleccionada) y el estado que necesita para saber qué grupos están vacíos.
- No se ejecutan acciones: las teclas de las acciones no hacen nada en este hito.

Follow up:
Idea: C — una tabla de acciones pura en un módulo propio, y `Panel.tsx` la recorre para dibujar; la tabla no depende de React.

    // src/ui/actions.ts — solo datos, sin lógica de ejecución
    ACCIONES = [ { id, categoria, label, tecla?, danger? }, ... ]

    // Panel.tsx
    categoríasVisibles = filtrar categorías según grupos con entradas y archivo bajo el cursor
    por cada categoría visible:
      <Category name>
        por cada acción: <Action label key danger />

Decisiones:

- Idea C: la tabla de acciones vive en un módulo aparte y el panel solo la recorre; deja listo el terreno para el cursor (t19), el filtro (t22) y las descripciones (t23) sin reescribir el dibujo.
- El Detail le pasa al Panel el archivo y el grupo de la fila seleccionada ya resueltos (en vez de `files` + `selected`), así el Panel no repite el aplanado de `rows`.
- Solo se dibujan categorías con acciones aplicables: una categoría de archivos aparece si su grupo tiene entradas, y `file:` solo si hay archivo bajo el cursor.
- El dibujo sigue al prototipo completo ya: banda de búsqueda inactiva y los 5 hints (`move`, `search`, `describe`, `run`, `close`), aunque `?`, `+`, `enter` y `↑↓` todavía no hagan nada; t19/t22/t23 agregan el comportamiento.
- El cierre del panel pasa a `x` (reemplaza el `esc` de t17): `esc` queda para limpiar y salir de la búsqueda en t22; la HintBar muestra `close: x`.
- `Band` se extrae a `src/ui/components/Band.tsx` y lo reutilizan Listing y Panel; Listing conserva su comportamiento pasando adaptadores (`focused`, `onInput`, `onSubmit`).
- La tabla de acciones vive en `src/ui/actions.ts` como datos puros (categoría, label, tecla, danger); la lógica de ejecución de cada acción (el cómo del commit, stage, etc.) va en `src/core/` en el hito de acciones, no acá.

Verificación: visual — correr `bun dev` y probar:
  1. entrar a un repo con archivos en staged, unstaged y untracked; abrir con `p`: se ve la banda `search` inactiva, las categorías staged/unstaged/untracked/repo y `file: <path>`, cada acción con su label y su tecla cuando existe, `discard changes` en color warning y la HintBar `move: ↑↓ · search: ? · describe: + · run: enter · close: x`
  2. en un repo limpio (sin archivos) el panel muestra solo `repo`; con el cursor del Detail en un archivo de otro grupo, el `file: <path>` cambia y las categorías de grupos vacíos no aparecen
  3. no aparecen acciones fuera de v1: ni open in editor/terminal, ni copy path/remote url, ni open on remote, ni discard en unstaged/untracked
  4. apretar las teclas de las acciones (`c`, `s`, `f`, `p`, `P`), `↑↓`, `?` y `enter` no hace nada (no stagea ni ejecuta); `x` cierra el panel; con el panel abierto `c` sigue toggleando el console overlay y con el overlay visible ninguna tecla del panel ni del Detail actúa
  5. en el Listing la búsqueda sigue igual después del refactor de `Band`: `?` activa, tipear filtra, `esc` limpia y sale, `enter` abre el Detail, y `cancel: esc` aparece con query o en modo búsqueda

### t19 — mover el cursor del panel sobre las acciones visibles con wrap y scroll al seleccionado

Enunciado:
El ActionPanel ya dibuja las categorías y sus acciones (t18), pero no tiene cursor: las filas `move: ↑↓` de la HintBar no hacen nada. Hace falta un cursor que recorra solo las acciones visibles —nunca los títulos de categoría—, arranque en la primera visible, se mueva con `↑` y `↓` (y `j`/`k`) con wrap (desde la última baja a la primera y al revés) y resalte la fila seleccionada con fondo `THEMES.selection` cubriendo toda la fila, label y tecla incluidas, como `Entry` en el Detail. Cada movimiento asegura que la fila seleccionada quede visible en el `scrollbox` del panel. El estado guarda el `id` de la acción, no su posición (idea B), así que si el id no está entre las visibles se usa la primera. `x` sigue cerrando el panel, las teclas de acción (`c`, `s`, `f`, `p`, `P`, `enter`) siguen sin hacer nada, y con el panel abierto `c` sigue toggleando el console overlay y el overlay visible deja todo inerte. Fuera de esta hoja: el filtro de `?` (t22), las descripciones (t23) y ejecutar acciones con `enter`.

Ejemplo: con el cursor del Detail en un archivo de unstaged y el panel abierto, la primera acción visible (`commit` de staged) arranca seleccionada con la fila entera en `selection`; apretar `↓` pasa a `unstage all`, salta el título `unstaged` y sigue en `stage all`; desde la última acción del panel `↓` vuelve a la primera y desde la primera `↑` va a la última.

Follow up:
Idea: B — el cursor guarda el `id` de la acción seleccionada (`useState<string | null>`), el id efectivo se deriva en el render (si el id guardado no está entre las visibles, cae en la primera) y el `scrollbox` existente scrollea con `scrollChildIntoView` sobre el `id` de la fila seleccionada.

    // Panel.tsx
    selected = useState<string | null>(null)
    visibles = categorías.flatMap(cat => ACTIONS.filter(a => a.category === cat))
    efectivo = visibles.find(a => a.id === selected) ?? visibles[0]

    useKeyboard:
      si renderer.console.visible: return
      si x: onClose(); return
      si (↓ o j) o (↑ o k), y visibles.length > 0:
        i = visibles.indexOf(efectivo)
        ↓ / j: setSelected(visibles[(i + 1) % visibles.length].id)
        ↑ / k: setSelected(visibles[(i - 1 + visibles.length) % visibles.length].id)
      // las teclas de acción y enter siguen sin hacer nada

    JSX:
      ActionRow id={action.id} selected={efectivo.id === action.id}
        fondo THEMES.selection si selected, cubriendo toda la fila

    useEffect (scroll):
      si efectivo: scrollRef.current.scrollChildIntoView(efectivo.id)
      // variante a probar: si efectivo es la primera acción de su categoría,
      // scrollear también para mostrar el título (`cat:<categoría>`)

Decisiones:

- Idea B: el cursor guarda el `id` de la acción, no su índice; sobrevive a que la lista visible cambie sin recalcular posiciones (lo desbloquea t22).
- Id efectivo derivado en el render con `useState<string | null>` y fallback a la primera visible: sin `useEffect` que sincronice estado y lista cuando el filtro de t22 achique las visibles.
- `↑`/`↓` y `j`/`k` mueven el cursor, como en Listing y Detail; la hint dice `move: ↑↓` (decisión del humano, revisada).
- El cursor no se para en los títulos de categoría, solo en acciones visibles.
- La selección resalta toda la fila de la acción con `THEMES.selection`, como `Entry` y `Row`.
- El estado del cursor vive en `Panel`, así que cerrar y reabrir el panel vuelve a la primera acción visible.
- El scroll asegura la fila seleccionada visible; si al caer en la primera acción de una categoría su título queda fuera de la vista, se prueba el arrastre del título y se elige la variante mirando (queda a decidir en la verificación visual).
- Fuera de la hoja: `?` (t22), `+` (t23) y `enter` ejecutando acciones.

Verificación: visual — correr `bun dev` y probar:
  1. entrar a un repo con archivos en staged, unstaged y untracked, abrir el panel con `p`: la primera acción visible arranca seleccionada y toda su fila (label y tecla) está con fondo `selection`
  2. `↓`/`j` bajan de a una acción saltando los títulos de categoría, y desde la última vuelven a la primera; `↑`/`k` suben de a una y desde la primera van a la última
  3. las teclas de acción (`c`, `s`, `f`, `p`, `P`) y `enter` no hacen nada; `x` cierra el panel; con el panel abierto `c` sigue toggleando el console overlay y con el overlay visible ninguna tecla mueve el cursor
  4. con la ventana baja como para que la lista desborde, moverse hasta el fondo y verificar que la fila seleccionada siempre queda visible en el panel
  5. caer en la primera acción de una categoría (ej. `fetch` en `repo`) mirando si su título queda fuera de la vista; probar con y sin arrastre del título de categoría, comparar y quedarse con la variante; al cerrar con `x` y reabrir con `p`, el cursor vuelve a la primera acción

### t22 — buscar acciones con ?: filtra en vivo, esc limpia y sale, enter confirma

Enunciado:
El ActionPanel ya tiene cursor sobre sus acciones (t19), pero el `Band` de arriba está muerto: apretar `?` no hace nada y no hay forma de acotar la lista cuando el panel tiene muchas acciones. Hace falta que la búsqueda funcione en el panel con el search estándar app-wide, igual que en el Listing: `?` activa la edición, tipear filtra las acciones visibles en vivo, `esc` limpia y sale del modo búsqueda, `enter` confirma conservando la query como filtro. Mientras el input tiene foco, las letras van al input (también `x`, `j`, `k` y `?`) y las flechas no mueven el cursor; el cursor solo se mueve en modo navegación sobre las acciones visibles. El filtro compara contra el `label` de cada acción con `includes`, case-insensitive y con la query trimmeada: `sta` deja `stage all` y `stage/unstage`, `push` deja solo `push`. Las categorías que quedan sin acciones visibles no se dibujan; si nada matchea, la lista queda vacía sin mensaje. Cada vez que cambia la query el cursor arranca en la primera acción visible. Al apretar `?` con una query ya confirmada, el input vuelve a tomar foco con esa query intacta. En modo navegación `x` sigue cerrando el panel, `esc` limpia la query si hay (si no hay query, no hace nada) y `enter` sigue sin ejecutar acciones en este hito. La lógica de modo y query es compartida con el Listing, que debe seguir comportándose exactamente como hoy.

Ejemplo: en el panel de un repo con archivos, apretar `?` enfoca el input y aparece `cancel: esc`; tipear `sta` filtra a `stage all` (unstaged) y `stage/unstage` (file), oculta las categorías sin matches y el cursor queda en la primera; `enter` confirma y la lista sigue filtrada con `sta` en el Band; `?` vuelve a enfocar con `sta` intacto; `esc` limpia la query y vuelve a mostrar todas las categorías y acciones sin cerrar el panel; `x` en navegación cierra el panel. Si se tipea `zzz`, no queda ninguna acción visible, `↑↓` y `enter` no hacen nada, y `esc` limpia la query.

Restricciones:

- La lógica de modo y query vive en un hook compartido entre Listing y Panel; el hook no filtra ni conoce OpenTUI.
- El filtro de Panel es solo por `label`; no matchea por categoría ni por tecla.
- Sin resultados no hay mensaje: la lista de acciones queda vacía.
- Al cambiar la query el cursor cae siempre en la primera visible, como Listing resetea a la primera fila.
- Mientras el modo es búsqueda, las flechas no navegan y las letras no disparan teclas del panel (`x` no cierra).
- En navegación, `esc` con query limpia; sin query no hace nada: `x` sigue siendo el único cierre.
- Fuera de esta hoja: ejecutar acciones con `enter`, las descripciones con `+` (t23) y el mensaje de sin resultados.

Follow up:
Idea: B — un hook de búsqueda compartido (`useSearch`) con estado puro de modo y query y acciones `start`/`confirm`/`clear`; cada pantalla cablea sus propias teclas y filtra su propia lista; en Panel el filtro es por `label` y el cursor vuelve a la primera visible en cada cambio de query.

    // src/ui/hooks/useSearch.ts
    useSearch():
      mode = useState<'navigation' | 'typing'>('navigation')
      query = useState('')
      start() = setMode('typing')             // conserva la query
      confirm() = setMode('navigation')       // conserva la query
      clear() = setQuery(''); setMode('navigation')
      return { mode, query, setQuery, start, confirm, clear }

    // Panel.tsx
    search = useSearch()
    categorias = CATEGORIES filtradas por grupos con entradas y archivo bajo el cursor (t18)
    q = search.query.trim().toLowerCase()
    visibles = categorias.flatMap(cat => ACTIONS.filter(a => a.category === cat
      && (q === '' || a.label.toLowerCase().includes(q))))
    categoriasVisibles = categorias.filter(cat => visibles.some(a => a.category === cat))
    efectivo = visibles.find(a => a.id === selected) ?? visibles[0]

    useKeyboard:
      si c: toggle console; return
      si renderer.console.visible: return
      si search.mode === 'typing':
        si escape: search.clear(); return
        // resto de teclas: las maneja el input enfocado
        return
      si x: onClose(); return
      si ?: search.start(); return
      si escape: si search.query !== '': search.clear(); return
      si (↓/j o ↑/k) y visibles.length > 0: mover selected (wrap)
      // enter y teclas de acción siguen sin hacer nada

    JSX:
      <Band focused={search.mode === 'typing'} query={search.query}
            onInput={(v) => { search.setQuery(v); setSelected(null) }}
            onSubmit={() => search.confirm()} />
      // renderiza categoriasVisibles; sin matches, scrollbox vacío

    // Listing.tsx
    search = useSearch()  // reemplaza su useState<Modes>
    useKeyboard:
      si c: toggle console; return
      si renderer.console.visible: return
      si escape y (search.mode === 'typing' o search.query.length > 0):
        search.clear(); setSelected(0); return
      si search.mode === 'navigation' y ?: search.start()
      // resto igual que hoy, leyendo search.mode y search.query
    JSX:
      <Band focused={search.mode === 'typing'} query={search.query}
            onInput={(v) => { setSelected(0); search.setQuery(v) }}
            onSubmit={() => search.confirm()} />

Decisiones:

- Idea B: hook compartido `useSearch` en `src/ui/hooks/useSearch.ts` con estado puro (`mode`, `query`, `setQuery`) y acciones `start`/`confirm`/`clear`; cada pantalla cablea sus propias teclas y filtra su lista.
- El hook no filtra: Listing sigue filtrando por `name` y Panel por `label`.
- Filtro de Panel solo por `label` con `includes`, case-insensitive y query trimmeada; categorías sin matches se ocultan y cero matches deja lista vacía sin mensaje.
- Al cambiar la query el cursor cae siempre en la primera visible (Panel resetea `selected` a `null` en `onInput`, y el `efectivo` derivado de t19 hace el resto).
- `?` reabre la edición con la query intacta (`start()` conserva la query), igual que Listing.
- Mientras el input tiene foco, las letras (incluidas `x`, `j`, `k`, `?`) van al input y las flechas no navegan; `x` cierra solo en navegación.
- `esc` en typing limpia y sale a navegación; `esc` en navegación limpia la query si hay y si no no hace nada; `x` sigue siendo el único cierre.
- `enter` en typing confirma y conserva la query; en navegación sigue sin ejecutar acciones en este hito.
- El `Band` se conecta al estado real del hook; `cancel: esc` aparece con foco o query (ya lo hace Band) y los hints no cambian.
- Listing conserva su reset de `selected` a 0 al tipear y al limpiar (es dueño de su cursor por índice) y su filtrado por `name`.

Verificación: visual — correr `bun dev` y probar:
  1. en el Detail de un repo con archivos, abrir el panel con `p`: `?` enfoca el Band y aparece `cancel: esc`; tipear `sta` filtra en vivo a `stage all` y `stage/unstage`, oculta las categorías sin matches y el cursor queda en la primera visible
  2. con el input enfocado, tipear `xj` escribe `xj` en la query (no cierra el panel ni mueve el cursor) y las flechas no mueven el cursor; con una query sin matches (ej. `zzz`) el panel queda sin acciones y `↑↓`/`enter` no hacen nada
  3. `enter` confirma y sale del modo búsqueda conservando la query y la lista filtrada; `esc` limpia la query y vuelve a mostrar todas las categorías y acciones sin cerrar el panel; con la query limpia, `esc` no hace nada y `x` cierra el panel
  4. con una query confirmada, `?` vuelve a enfocar el Band con la query intacta; `esc` limpia y sale del modo búsqueda
  5. en el Listing la búsqueda sigue igual después del cambio al hook: `?` activa, tipear filtra repos, `esc` limpia y sale del modo búsqueda, `esc` en navegación con query limpia sin salir, `enter` en búsqueda confirma conservando la query y `enter` en navegación abre el Detail; `cancel: esc` aparece con query o en modo búsqueda
  6. con el panel abierto `c` sigue toggleando el console overlay y con el overlay visible ninguna tecla de búsqueda ni del panel actúa

### t23 — alternar las descripciones de las acciones con +

Enunciado:
El ActionPanel ya muestra sus acciones con label y tecla y la HintBar anuncia `describe: +`, pero `+` no hace nada y ninguna acción explica qué hace. Hace falta que cada acción tenga una descripción corta y que `+` alterne entre verlas y ocultarlas, sin ejecutar acciones ni cambiar lo que hace el resto de las teclas en este hito.

Ejemplo: en el panel de un repo con archivos, apretar `+` pasa cada acción visible a mostrar debajo de su label una segunda línea en `muted` con su descripción (por ejemplo `commit` muestra `write a commit with the staged files`), la tecla sigue a la derecha a la altura del label y la fila seleccionada resalta con `selection` las dos líneas; el hint de la barra cambia a `hide: +`. Apretar `+` de nuevo vuelve a las filas de una sola línea y al hint `describe: +`. Con el panel recién abierto las descripciones arrancan ocultas, y al cerrar y reabrir vuelven a arrancar ocultas. En modo búsqueda (input enfocado) `+` se escribe en la query como cualquier letra y no togglea; solo togglea en navegación.

Restricciones:

- Las descripciones son textos fijos que viven con cada acción en la tabla de acciones: los del prototipo para las acciones de v1 y `toggle this file between staged and unstaged` para `stage/unstage` de `file`. Las acciones que no están en v1 no llevan descripción porque no se dibujan.
- Con las descripciones visibles, cada fila visible ocupa dos líneas (label arriba, descripción abajo en `muted`); la tecla queda a la derecha en la línea del label y la selección cubre toda la fila, descripción incluida.
- La descripción se muestra en todas las acciones visibles, no solo en la seleccionada.
- El estado del toggle es local del panel: arranca oculto y se pierde al cerrar y reabrir el panel; no lo recuerdan Detail ni App.
- En modo typing `+` va al input (como cualquier letra en t22) y no togglea; en navegación togglea. Con el console overlay visible no hace nada; `c` sigue toggleando el overlay.
- El filtro de búsqueda de t22 sigue mirando solo el `label`; la descripción no participa del filtro ni se puede buscar por ella.
- Al togglear, el scroll se reacomoda para dejar visible la acción seleccionada, como al mover el cursor en t19.
- La HintBar muestra `describe: +` con las descripciones ocultas y `hide: +` con las visibles.
- No cambian las demás teclas: `x` cierra en navegación, `enter` sigue sin ejecutar acciones y las teclas de las acciones siguen inertes. Fuera de esta hoja: ejecutar acciones y cualquier cambio en la búsqueda o en el cursor del panel.

Follow up:
Idea: A — la descripción es un campo de la acción en la tabla `ACTIONS` y el panel guarda un booleano local `showDesc` que `+` togglea en navegación; cada acción visible se dibuja en dos líneas cuando está prendido, el scroll mantiene visible la seleccionada y la HintBar alterna `describe: +` / `hide: +`.

    // actions.ts
    Action += desc?: string   // textos del prototipo + el de file-stage
    ACTIONS = [ { ...acción, desc: '...' }, ... ]

    // Panel.tsx
    showDesc = useState(false)

    useKeyboard:
      si c en navegación: toggle console; return
      si console.visible: return
      si search.mode === 'typing': return   // '+' va al input como t22
      si x: onClose(); return
      si ?: search.start(); return
      si escape: ... (t22)
      si +: setShowDesc(v => !v); return
      // flechas/j/k como t19; enter y teclas de acción siguen inertes

    ActionRow:
      si showDesc y action.desc:
        columna:
          fila: label (warning si danger) + tecla a la derecha
          text muted: action.desc
      si no: como hoy (label + tecla)
      fondo selection si selected cubre toda la fila

    useEffect scroll: depende también de showDesc → scrollChildIntoView(efectivo)
    HintBar: describe: + / hide: + según showDesc

Decisiones:

- Idea A: la descripción vive en la tabla `ACTIONS` como campo de la acción; el panel solo la dibuja y no hay mapa paralelo de textos.
- El toggle es un booleano `showDesc` local de `Panel` que arranca apagado: el panel se desmonta al cerrar, así que Detail y App no se enteran y al reabrir vuelve a oculto.
- `+` togglea solo en navegación; en typing va al input como cualquier letra (t22) y con el console overlay visible queda inerte.
- Con `showDesc` activo, todas las acciones visibles muestran su descripción en una segunda línea debajo del label, en `muted`, con la tecla a la derecha en la línea del label y la selección cubriendo las dos líneas.
- Los textos son los del prototipo y `toggle this file between staged and unstaged` para `stage/unstage` de `file`, que el prototipo no tiene.
- Al togglear `+`, el efecto de scroll de t19 corre de nuevo para mantener visible la acción seleccionada.
- La HintBar alterna `describe: +` / `hide: +` según `showDesc`.
- El filtro de t22 sigue siendo solo por `label`; la descripción no se busca.
- Fuera de la hoja: `enter` sigue sin ejecutar acciones y las teclas de acción siguen inertes.

Verificación: visual — correr `bun dev`, entrar a un repo con archivos en staged/unstaged/untracked y abrir el panel con `p`:
  1. al abrir el panel las filas se ven de una sola línea y la HintBar dice `describe: +`; apretar `+` y cada acción visible muestra su descripción en una segunda línea en `muted`, con la tecla a la derecha en la línea del label, y la HintBar pasa a `hide: +`
  2. la acción seleccionada resalta con `selection` las dos líneas (label y descripción); moverse con `↑↓` mantiene la fila seleccionada visible
  3. apretar `+` de nuevo vuelve a las filas de una línea y a `describe: +`; cerrar con `x` y reabrir con `p` arranca con las descripciones ocultas
  4. los textos son los del prototipo para las acciones de v1 y `toggle this file between staged and unstaged` para `stage/unstage` de `file`
  5. con `?` activo (input enfocado), tipear `+` lo escribe en la query y no togglea las descripciones; confirmar con `enter` y apretar `+` en navegación sí las togglea
  6. con las descripciones visibles, `x` sigue cerrando en navegación, `enter` y las teclas de acción siguen sin hacer nada, y con el console overlay visible (`c`) `+` no togglea; el filtro de búsqueda por `label` sigue igual que en t22
