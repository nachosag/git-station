## Hito 3 — ActionPanel: abrirlo y navegarlo

**Por qué este hito primero:** el ActionPanel es la tercera y última pantalla del flujo (Listing → Detail → ActionPanel) y la única pieza de UI sin construir. Separar el cascarón (abrir, dibujar, navegar, buscar, cerrar) de las acciones que ejecuta mantiene las hojas chicas y deja que cada acción de git entre en su propio hito con su verificación real.

**Qué NO entra:** ejecutar acciones (stage all, unstage all, refresh status, stage/unstage de archivo): en este hito las filas se dibujan y navegan, pero `enter` todavía no ejecuta nada. Acciones de red (fetch/pull/push), destructivas con confirmación (discard) y commit in-app quedan para los hitos siguientes. Tampoco se dibujan las acciones de `03-fuera-de-v1.md` (open in editor, terminal, copy path/url, open on remote).

**Contexto mínimo:** PRD `02-alcance-v1.md` (ActionPanel recortado, tabla de 9 acciones), `04-requerimientos.md` (el panel abierto es dueño del teclado, search estándar, hints `acción: tecla`), `03-fuera-de-v1.md`. Referencia visual: `prototipes/ActionPanel.html`.

### Hojas

- [ ] t17 — abrir el ActionPanel con p desde el Detail
- [ ] t18 — dibujar el ActionPanel flotante con categorías, acciones, teclas rápidas e hints como el prototipo
- [ ] t19 — mover el cursor del panel sobre las acciones visibles con wrap y scroll al seleccionado
- [ ] t20 — bloquear las teclas del Detail mientras el ActionPanel está abierto
- [ ] t21 — cerrar el ActionPanel con esc y devolver el foco al Detail
- [ ] t22 — buscar acciones con ?: filtra en vivo, esc limpia y sale, enter confirma
- [ ] t23 — alternar las descripciones de las acciones con +
