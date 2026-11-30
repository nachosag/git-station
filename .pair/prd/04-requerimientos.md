# 04 — Requerimientos clave

- **Navegación sin mouse** en todo el flujo Listing → Detail → ActionPanel. El panel abierto es el dueño del teclado; nada de la vista de abajo responde a teclas mientras esté abierto.
- **Search estándar app-wide**: `?` activa, `esc` limpia y sale, `enter` confirma manteniendo la query. Mismo patrón en Listing y ActionPanel.
- **Acciones destructivas con confirmación explícita obligatoria** (ej. discard changes). Nunca al enter distraído de una navegación.
- **Ahead/behind se calcula localmente**: rama local vs remote-tracking ref (`origin/main`). La app **nunca accede a la red por iniciativa propia**; `fetch` es la única acción que actualiza la vista del remote. Un estado viejo no es bug: es el contrato.
- **Detached HEAD**: el repo se lista igual, con ahead/behind vacíos (como `detached-demo` en el prototipo).
- **La UI respeta los tokens del tema de los prototipos**: `--bg #16161e`, `--surface #1a1b26`, `--border #3b4261`, `--text #c0caf5`, `--muted #565f89`, `--attention #e0af68` (keys, dirty/ahead/behind, query), `--warning #f7768e` (destructivas), `--selection #2f334d`, monoespaciada (JetBrains Mono / Fira Code), bordes rectos, sin decoración.
- Hints de teclas: una línea abajo, formato `acción: tecla`.
