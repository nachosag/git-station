# 01 — Visión

`git-station` es un **mini-cliente git por repo**, en terminal.

- El **Listing es la puerta**: un índice navegable de repos con su estado (branch, dirty, ahead/behind). El producto real es el **Detail**, donde se labura un repo a la vez: ver qué cambió, stagear, committear.
- **Teclado-first**: todo el flujo se opera sin mouse.
- Estética **Tokyo Night** de los prototipos: `.pair/prototipes/` es la referencia visual de autoridad (Listing.html = proto 11, Detail.html, ActionPanel.html).
- El nombre del binario es **`git-station`**, siempre.

## Filosofía del producto

- **Las acciones en masa entre repos quedan fuera del producto** — no es un dashboard que fetchea/pullea "todo": la unidad de trabajo es un único repo.
- Las acciones en masa **dentro** de un único repo (stage all, unstage all) son bienvenidas.
- La app nunca toca la red por iniciativa propia; el usuario decide cuándo (fetch/pull/push bajo demanda).
