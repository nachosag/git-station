# 02 — Alcance v1

## Listing (referencia: Listing.html, proto 11)

- Tabla `# | repo / branch | dirty/ahead/behind` (columna de sync única a la derecha: `✱ / ↑n / ↓n`).
- Búsqueda incremental app-wide: `?` activa, filtra en vivo, `esc` limpia y sale, `enter` confirma manteniendo la query.
- Navegación circular con wrap: `j/k` y flechas.
- `enter` abre el Detail del repo seleccionado.

## Detail (referencia: Detail.html)

- Meta superior: `branch → upstream` (ej. `main → origin/main`), path del repo, `↑ n / ↓ n`.
- Grupos de archivos: **staged / unstaged / untracked**, con título y contador.
- Un solo cursor que cruza los grupos con wrap.
- `space` hace **stage/unstage** según el grupo del cursor (el hint contextual se adapta: "stage"/"unstage").
- `p` abre el ActionPanel flotante (con scrim; el Detail se atenúa).

## ActionPanel — recortado (referencia: ActionPanel.html)

Paleta flotante centrada, con categorías, teclas rápidas donde existen y las destructivas marcadas en color warning:

| Categoría | Acciones |
| --- | --- |
| staged | **commit (c)** · unstage all |
| unstaged | stage all (s) |
| untracked | stage all |
| repo | fetch (f) · pull (p) · push (P) · refresh status |
| file (contextual al cursor del Detail) | stage/unstage · discard changes (danger) |

- Búsqueda de acciones (`?`) y toggle de descripciones (`+`) como en el prototipo.
- El panel es dueño del teclado mientras está abierto; `esc` lo cierra.

## Commit in-app

- Al elegir `commit (c)`, se abre un **input inline dentro del panel** (patrón visual del search: banda superior).
- Mensaje de **una línea**, sin longitud máxima arbitraria (se muestra truncado si no entra).
- `enter` confirma y committea; `esc` cancela sin efectos. Sin confirmación extra: `enter` es la confirmación.

## Config

- Ubicación: `~/.config/git-station/config.json`. Si `GIT_STATION_CONFIG` está definida, contiene la ruta de un archivo JSON alternativo y se usa en lugar del archivo del usuario (override para testing).
- **Merge** sobre los defaults (estilo VS Code): existe una config por defecto; el archivo del usuario sobreescribe claves.
- Claves: `roots` (array de paths absolutos a escanear; default: `[$HOME]` resuelto a path absoluto) e `ignore` (array de nombres de directorio a saltar en cualquier profundidad; default: `node_modules`, `vendor`, `dist`, `build`, `.cache`, `__pycache__`, `.venv`). No hay lista de repos: la app los descubre escaneando `roots`.
- Descubrimiento de repos por escaneo de directorios raíz, excluyendo los directorios cuyo nombre figure en `ignore`.
