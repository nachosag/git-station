## Hito 4 — ActionPanel ejecuta las acciones locales

**Por qué este hito ahora:** el cascarón del panel ya abre, navega, busca y togglea descripciones, pero `enter` no hace nada. Sin red y sin input inline, este hito deja el flujo Detail ↔ Panel operativo de punta a punta y es el primer write real del panel.

**Qué NO entra:** commit in-app (input inline del panel), fetch/pull/push (red), la confirmación de salida y cualquier acción de `03-fuera-de-v1.md`. Todo es git local contra el repo abierto.

**Contexto mínimo:** PRD `02-alcance-v1.md` (tabla de acciones, destructivas), `04-requerimientos.md` (confirmación explícita obligatoria, nunca red por iniciativa propia), `05-criterios-aceptacion.md` (punto 2).

### Hojas

- [ ] t24 — operaciones git de stage/unstage (all y por archivo) con tests
- [ ] t25 — operación git de discard de archivo con tests
- [ ] t26 — enter ejecuta stage all del grupo unstaged y refresca el estado del repo
- [ ] t27 — enter ejecuta stage all del grupo untracked y refresca el estado del repo
- [ ] t28 — enter ejecuta unstage all y refresca el estado del repo
- [ ] t29 — enter ejecuta stage/unstage del archivo del cursor y refresca el estado del repo
- [ ] t30 — discard pide confirmación explícita antes de tocar el archivo
- [ ] t31 — refresh status re-lee los grupos del repo abierto
- [ ] t32 — mostrar el error de git en el panel cuando una acción falla
