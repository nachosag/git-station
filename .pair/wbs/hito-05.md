## Hito 5 — Commit in-app: el mensaje se escribe en la banda del panel

**Por qué este hito ahora:** es el único write de v1 que falta sin red y el primer criterio de aceptación: hoy el panel ya ejecuta stage/unstage/discard, pero `commit` no hace nada. Cierra el flujo Detail ↔ Panel con un input inline nuevo (el único pedazo de la v1 sin prototipo hasta ahora: ya está en `prototipes/ActionPanel.html`, estado con `C`).

**Qué NO entra:** fetch/pull/push (red, hito 6), el editor externo de mensajes y cualquier acción de `03-fuera-de-v1.md`. Tampoco hay confirmación extra del commit: `enter` es la confirmación. Las teclas rápidas de las acciones que todavía no tienen operación (`f`, `p`, `P`) son no-op en t39.

**Contexto mínimo:** PRD `02-alcance-v1.md` (Commit in-app, teclas rápidas), `04-requerimientos.md` (search estándar, teclado dueño del panel), `05-criterios-aceptacion.md` (punto 1). Referencia visual: `prototipes/ActionPanel.html` (estado commit: `C` abre la banda como `commit message`, hint bar `confirm: enter` · `cancel: esc`, la búsqueda y su filtro se preservan al volver).

### Hojas

- [ ] t33 — operación git de commit con el mensaje recibido, con tests
- [ ] t34 — la tecla C del panel abre el input inline de commit
- [ ] t35 — enter del input crea el commit con el mensaje tipeado
- [ ] t36 — el commit refresca el estado del repo en el Detail
- [ ] t37 — esc del input cancela sin efectos y vuelve al panel
- [ ] t38 — el mensaje largo se ve truncado en la banda, sin largo máximo
- [ ] t39 — las teclas rápidas del panel ejecutan la acción marcada
