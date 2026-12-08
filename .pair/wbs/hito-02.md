## Hito 2 — Detail: ver y stagear los archivos del repo

**Por qué este hito ahora:** el producto real es el Detail (01-vision). Con el Listing parado en el hito 1, acá se cierra el primer tramo del flujo: enter entra, se ve qué cambió por grupo, se stagea y se vuelve. Es también el primer git de escritura (stage/unstage) y la primera navegación entre pantallas.

**Qué NO entra:** ActionPanel, `p` (no existe a dónde entrar todavía; se cablea en el hito del ActionPanel), commit, discard changes, fetch/pull/push, diff de contenido por archivo. Todo stage/unstage es el único write; el resto sigue siendo lectura local.

**Contexto mínimo:** PRD `02-alcance-v1.md` (Detail), `04-requerimientos.md` (detached HEAD, tokens, hints `acción: tecla`), `06-restricciones.md` (stack). Referencia visual: `prototipes/Detail.html`.

### Hojas

- [x] t10 — enter del Listing abre el Detail del repo seleccionado
- [ ] t11 — lectura de archivos por grupo: staged, unstaged, untracked
- [ ] t12 — render del Detail: meta branch → upstream, path y grupos con título y contador
- [ ] t13 — cursor único que cruza los grupos con wrap
- [ ] t14 — space hace stage/unstage según el grupo del cursor y refresca el estado
- [ ] t15 — esc vuelve al Listing sin perder la selección

## Diseño

### t10

Enfoque elegido: aprender (se mantiene). Se gana el contexto de por qué las cosas fallan; se pierde calidad inmediata y se bancan los refactors cuando toquen.

Decisión del humano: el Detail es una página nueva, hermana del Listing, no un hijo suyo. Por eso el cambio de página vive en App y no dentro de Listing. El repo que se abre es el argumento de la página Detail, no estado del Listing.

Estado: App guarda el repo abierto con `useState<RepoRow | null>` y la página con `useState<View>`, donde `View = 'listing' | 'detail'`. Un mapa `pages` arma el render: `listing` renderiza `<Listing>` con `onEnter={{ setPage, setRepo }}`; `detail` renderiza `<Detail repo={repo}>`. El repo y la página se setean en el mismo `enter`.

Listing recibe `onEnter: { setPage, setRepo }`. En su handler de teclado, `enter` (tecla `return`) en modo `navigation` con `filtered[selected]` definido llama a `setRepo(filtered[selected])` y `setPage('detail')`. El `enter` del modo `typing` sigue confirmando la query (t08). El repo no se guarda en Listing: se toma de `filtered[selected]` en el instante del enter.

Detail queda como está: stub que recibe `repo` y muestra sus datos. Sin teclado a propósito: hasta t15 no hay vuelta, y la única salida es matar el proceso.

Casos borde:

- Search inactivo: `enter` abre. Search activo (`typing`): `enter` confirma la query y no abre.
- Con la lista filtrada vacía, `filtered[selected]` es `undefined` (`noUncheckedIndexedAccess`): `enter` no hace nada.
- Detached HEAD o ahead/behind en `null`: el stub muestra lo que haya sin caerse.

Costo diferido a t15: al abrir el Detail, Listing se desmonta y `selected` y `query` se reinician. Se acepta: t15 resuelve la vuelta y, si hace falta, sube la selección a App (el estado que debe sobrevivir a un desmonte vive en el componente que no se desmonta).

Fronteras: se toca `src/ui/App.tsx` (estado `repo` y `page`, tipo `View`, mapa de render, callback `onEnter`) y `src/ui/pages/Listing.tsx` (prop `onEnter` y el `enter`). `src/ui/pages/Detail.tsx` ya existe y no se toca. Fuera: Table, status, config.

Herramientas: ninguna nueva; `useState` y `useKeyboard` ya están en uso.

Check: al presionar enter con el search inactivo se ve el stub del Detail mostrando el path del repo seleccionado
