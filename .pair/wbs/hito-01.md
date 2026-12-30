## Hito 1 — Walking skeleton: Listing completo con datos reales

**Por qué este hito primero:** concentra las tres incógnitas más riesgosas del stack — integrar Bun + OpenTUI, leer estado real de git y clavar el tema de los prototipos — en un solo entregable, y deja parado el esqueleto que después vestimos con Detail y ActionPanel.

**Qué NO entra:** Detail, ActionPanel, commit, y el `enter` que abre el Detail (no existe a dónde entrar todavía; se cablea en el hito del Detail). Sin red en ninguna parte: solo lectura local.

**Contexto mínimo:** PRD `02-alcance-v1.md` (Listing), `04-requerimientos.md` (search estándar, ahead/behind local, tokens), `06-restricciones.md` (stack). Referencia visual: `prototipes/Listing.html`.

### Hojas

- [x] t01 — bootstrap del proyecto Bun (deps, oxlint + oxfmt, scripts)
- [x] t02 — tokens del tema espejando los prototipos (theme.ts)
- [x] t03 — carga de config con merge: defaults + archivo del usuario (o el archivo que apunta GIT_STATION_CONFIG)
- [x] t04 — descubrimiento de repos: rutas explícitas y escaneo de raíces
- [x] t05 — lectura de estado git por repo: branch, dirty, ahead/behind, detached
- [x] t06 — app OpenTUI bootea y renderiza el panel Listing con los repos reales de la config
- [x] t07 — navegación circular con selección visible
- [x] t08 — búsqueda incremental del Listing
- [x] t09 — salida de la app

## Plan

### t01

Verificación: bun run check (lint + typecheck) sale 0

### t02

Verificación: al importar THEMES, los 8 tokens del PRD tienen sus valores exactos

### t03

Verificación: bun test config sale 0: default, override de clave y env var cubiertos

### t04

Verificación: bun test discovery sale 0 contra fixtures con ambos modos

### t05

Verificación: bun test status sale 0 contra un fixture repo con los cuatro casos

### t06

Verificación: al correr git-station se ve el panel con los repos y su estado, sin mouse

### t07

Verificación: j/k y flechas mueven la selección y wrappean al pasar el final

### t08

Verificación: ? activa, filtrar en vivo achica la lista, esc limpia y sale, enter confirma

### t09

Verificación: q cierra git-station y el proceso termina con exit 0
