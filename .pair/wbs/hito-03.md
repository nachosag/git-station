## Hito 3 — ActionPanel: abrirlo y navegarlo

**Por qué este hito primero:** el ActionPanel es la tercera y última pantalla del flujo (Listing → Detail → ActionPanel) y la única pieza de UI sin construir. Separar el cascarón (abrir, dibujar, navegar, buscar, cerrar) de las acciones que ejecuta mantiene las hojas chicas y deja que cada acción de git entre en su propio hito con su verificación real.

**Qué NO entra:** ejecutar acciones (stage all, unstage all, refresh status, stage/unstage de archivo): en este hito las filas se dibujan y navegan, pero `enter` todavía no ejecuta nada. Acciones de red (fetch/pull/push), destructivas con confirmación (discard) y commit in-app quedan para los hitos siguientes. Tampoco se dibujan las acciones de `03-fuera-de-v1.md` (open in editor, terminal, copy path/url, open on remote).

**Contexto mínimo:** PRD `02-alcance-v1.md` (ActionPanel recortado, tabla de 9 acciones), `04-requerimientos.md` (el panel abierto es dueño del teclado, search estándar, hints `acción: tecla`), `03-fuera-de-v1.md`. Referencia visual: `prototipes/ActionPanel.html`.

### Hojas

- [x] t17 — abrir el ActionPanel con p desde el Detail
- [x] t18 — dibujar el ActionPanel flotante con categorías, acciones, teclas rápidas e hints como el prototipo
- [x] t19 — mover el cursor del panel sobre las acciones visibles con wrap y scroll al seleccionado
- [ ] t22 — buscar acciones con ?: filtra en vivo, esc limpia y sale, enter confirma
- [ ] t23 — alternar las descripciones de las acciones con +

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
