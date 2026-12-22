## Hito 3 — ActionPanel: abrirlo y navegarlo

**Por qué este hito primero:** el ActionPanel es la tercera y última pantalla del flujo (Listing → Detail → ActionPanel) y la única pieza de UI sin construir. Separar el cascarón (abrir, dibujar, navegar, buscar, cerrar) de las acciones que ejecuta mantiene las hojas chicas y deja que cada acción de git entre en su propio hito con su verificación real.

**Qué NO entra:** ejecutar acciones (stage all, unstage all, refresh status, stage/unstage de archivo): en este hito las filas se dibujan y navegan, pero `enter` todavía no ejecuta nada. Acciones de red (fetch/pull/push), destructivas con confirmación (discard) y commit in-app quedan para los hitos siguientes. Tampoco se dibujan las acciones de `03-fuera-de-v1.md` (open in editor, terminal, copy path/url, open on remote).

**Contexto mínimo:** PRD `02-alcance-v1.md` (ActionPanel recortado, tabla de 9 acciones), `04-requerimientos.md` (el panel abierto es dueño del teclado, search estándar, hints `acción: tecla`), `03-fuera-de-v1.md`. Referencia visual: `prototipes/ActionPanel.html`.

### Hojas

- [x] t17 — abrir el ActionPanel con p desde el Detail
- [ ] t18 — dibujar el ActionPanel flotante con categorías, acciones, teclas rápidas e hints como el prototipo
- [ ] t19 — mover el cursor del panel sobre las acciones visibles con wrap y scroll al seleccionado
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
