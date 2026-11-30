# 06 — Restricciones técnicas

- **TypeScript + Bun** como runtime.
- **OpenTUI** para la TUI (core nativo en Zig, bindings TypeScript; framework de la gente de opencode).
- Lint/format: **oxlint + oxfmt**.
- Es una **TUI local** que habla con git: no hay otra infraestructura (sin server, sin daemon, sin base de datos).
- Referencia visual: `.pair/prototipes/` — los tokens del tema viven en los prototipos y se espejan en el código (comentario del proto 11: *"theme.ts mirrors it"*).
