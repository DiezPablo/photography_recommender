# Mediciones «antes» (spec 031)

Producción `https://safarirecommender.vercel.app`, 12-12-2026. Chromium sin JavaScript desactivado, `deviceScaleFactor` 1 en escritorio y el de Pixel 7 en móvil. Capturas en `docs/diseno/031/antes/<ancho>/<pagina>.png` con `<ancho>` = `1366`, `1440`, `1920` y `movil` (Pixel 7, 412 px).

Las imágenes se han reducido para el repositorio: recortadas a 2200 px de alto en escritorio y 3000 px en móvil, y cuantizadas a 24 colores. Las mediciones del DOM se hicieron sobre la página completa, antes de recortar.

## Cómo se midió

- Desbordes: `scrollWidth > clientWidth` (clasificado por `overflow-x`: cortado, scroll interno o visible), `overflow` cortado en vertical y scroll horizontal de la página.
- Interlineado: `line-height` calculado < 1,25 × `font-size` (`normal` cuenta como 1,2) en elementos con texto propio y 1,5 o más líneas de alto. En elementos en línea (`a`, `span`) el número de líneas es aproximado.
- Solape: rectángulos de hermanos con texto propio que se cruzan más de 2 px (excluye absolutos y fijos).
- Palabras partidas: `overflow-wrap:anywhere` o `word-break:break-all|break-word` en elementos con texto. Es el estilo, no una medición de que se parta de verdad.
- Columna: caracteres por línea = longitud del texto / líneas estimadas; > 80 (texto ≥ 80 car.) o < 25 (≥ 3 líneas, texto ≥ 40 car.).
- Huecos: tarjetas hermanas con la misma clase, con borde, fondo o sombra, separadas 0 a 8 px.
- Descartados: elementos `.sr` (solo lectores de pantalla, recortados a propósito) y el mapa Leaflet. `fieldset > legend` con `clientWidth` 1 a 4 px probablemente es también texto oculto para lectores; se deja listado por transparencia.
- Una fila de la tabla agrupa una página y un selector en los anchos indicados; `n` suma las coincidencias de todos los anchos y el valor es de un caso (el móvil si está).

## Rutas medidas y toques desde la portada

La portada (`/`) no tiene menú principal ni barra inferior (están vacíos en el modo `inicio`): solo el conmutador **Luz / Fauna** junto a la marca y los enlaces del propio contenido. En `/luz` y `/fauna` aparecen la cabecera de escritorio (3 secciones + «Más» desplegable) y, en móvil, la barra inferior (4 secciones, la cuarta es la página «Más»). «Más» cuenta un toque tanto en escritorio (abrir el `<details>`) como en móvil (ir a la página).

`/luz` redirige (307) a `/luz/dia/1/atardecer`, por eso `luz` y `luz-dia` son la misma pantalla.

| Página | Ruta | Toques | Camino |
|---|---|---|---|
| portada | `/` | 0 | — |
| luz | `/luz` | 1 | conmutador Luz |
| luz-dia | `/luz/dia/1/atardecer` | 1 | enlace de la portada |
| luz-dia-astro | `/luz/dia/1/astro` | 2 | Luz → pestaña Astro |
| luz-noche | `/luz/noche` | 2 | Luz → Noche (o «→ Noche» de la portada: 1) |
| luz-calendario | `/luz/calendario` | 2 | Luz → Calendario |
| luz-cal-mes | `/luz/calendario/diciembre` | 3 | Luz → Calendario → mes |
| luz-habitual | `/luz/habitual` | 3 | Luz → Más → Lo habitual |
| luz-hab-mes | `/luz/habitual/diciembre/atardecer` | 1 | enlace «Ver lo habitual» de la portada |
| luz-evento | `/luz/evento/boira-ebro` | 1 | tarjeta de la portada |
| luz-mas | `/luz/mas` | 2 | Luz → Más |
| luz-alertas | `/luz/alertas` | 1 | enlace de la portada |
| luz-metodo | `/luz/metodo` | 1 | enlace de la portada |
| luz-spot | `/luz/spot/cala-d-hort-03b9` | 1 | tarjeta de la portada |
| via-lactea | `/luz/via-lactea` | 3 | Luz → Noche → Vía Láctea |
| via-punto | `/luz/via-lactea?punto=40.4168,-3.7038` | 4 | … + enviar el formulario de punto o tocar el mapa (se elige con `?punto=lat,lon`) |
| luz-alinear | `/luz/alinear` | 3 | Luz → Noche → Alinear |
| plan | `/plan` | 1 | «Varios días» de la portada |
| buscar | `/buscar` | 1 | «Otra fecha» de la portada |
| fuentes | `/fuentes` | 1 | pie de la portada |
| fauna | `/fauna` | 1 | conmutador Fauna |
| fauna-carta | `/fauna/carta` | 2 | Fauna → Mapa |
| fauna-cal | `/fauna/calendario` | 2 | Fauna → Calendario |
| fauna-mas | `/fauna/mas` | 2 | Fauna → Más |
| fauna-hides | `/fauna/hides` | 3 | Fauna → Más → Hides |
| fauna-rarezas | `/fauna/rarezas` | 3 | Fauna → Más → Rarezas |
| fauna-normas | `/fauna/normas` | 3 | Fauna → Más → Normas |
| fauna-aqui | `/fauna/aqui` | 3 | Fauna → Más → Qué veo aquí |
| fauna-lugar | `/fauna/lugar/zona-donana` | 1 | tarjeta de la portada (o de /fauna: 2) |
| fauna-evento | `/fauna/evento/donana-invernada` | 1 | enlace de la portada |
| fauna-especie | `/fauna/especie/2480773` | 3 | Fauna → Calendario → especie |

Secciones no enlazadas desde menús: `/luz/habitual/<mes>/<tipo>` (desde la propia página de lo habitual), `/luz/dia/<d>/<tipo>` (pestañas de `/luz`), `/fauna/aqui?modo=finde` (enlace de `/fauna`).

## Los peores casos

Ordenados por páginas × anchos afectados. Los de interlineado de menús (`nav.menu`, `menu-mas`, `barra-inferior`) son un único estilo repetido en todo `/luz` y `/fauna`.

1. **overflow cortado (x)** `fieldset > legend`: 31 páginas, anchos 1366, 1440, 1920, movil. Ej.: scrollWidth 45 > clientWidth 4; overflow-x hidden.
2. **interlineado < 1,25** `nav.menu > a`: 27 páginas, anchos 1366, 1440, 1920. Ej.: line-height normal / font 14.08px = 1.20; 3 líneas.
3. **interlineado < 1,25** `details.menu-mas > summary`: 27 páginas, anchos 1366, 1440, 1920. Ej.: line-height normal / font 15.2px = 1.20; 3 líneas.
4. **interlineado < 1,25** `div.menu-mas-lista > a`: 27 páginas, anchos 1366, 1440, 1920. Ej.: line-height normal / font 14.08px = 1.20; 3 líneas.
5. **interlineado < 1,25** `nav.barra-inferior > a`: 27 páginas, anchos movil. Ej.: line-height normal / font 11.52px = 1.20; 4 líneas.
6. **interlineado < 1,25** `header.titular > h1`: 6 páginas, anchos 1366, 1440, 1920, movil. Ej.: line-height 33.6px / font 32px = 1.05; 2 líneas.
7. **interlineado < 1,25** `div.filtro-zona-cerca > button.boton`: 5 páginas, anchos 1366, 1440, 1920, movil. Ej.: line-height normal / font 14.72px = 1.20; 2 líneas.
8. **desborda (visible)** `a.fila > span.cifra.cifra-fila`: 5 páginas, anchos 1366, 1440, 1920, movil. Ej.: scrollWidth 91 > clientWidth 64; overflow-x visible.
9. **textos hermanos solapados** `li > a`: 5 páginas, anchos 1366, 1440, 1920, movil. Ej.: con li > small; solape 204x15px.
10. **interlineado < 1,25** `p.consulta-acciones > button.boton.boton-principal`: 5 páginas, anchos 1366, 1440, 1920, movil. Ej.: line-height normal / font 14.72px = 1.20; 2 líneas.
11. **overflow cortado (x)** `section.bloque-ranking > h2#donde-ir`: 4 páginas, anchos 1366, 1440, 1920, movil. Ej.: scrollWidth 82 > clientWidth 1; overflow-x hidden.
12. **interlineado < 1,25** `p.consulta-acciones > button.boton`: 4 páginas, anchos 1366, 1440, 1920, movil. Ej.: line-height normal / font 14.72px = 1.20; 2 líneas.
13. **interlineado < 1,25** `li > a`: 3 páginas, anchos 1366, 1440, 1920, movil. Ej.: line-height normal / font 15.2px = 1.20; 2 líneas.
14. **columna > 80 caracteres** `section.seccion > p`: 4 páginas, anchos 1366, 1440, 1920. Ej.: ~83 car/línea; ancho 1088px; font 16.5px.
15. **hueco entre tarjetas < 8px** `main.calendario > section.seccion`: 3 páginas, anchos 1366, 1440, 1920, movil. Ej.: 0.0px con hermana adyacente.

## Resumen por tipo

| Problema | Coincidencias |
|---|---|
| interlineado < 1,25 | 1401 |
| desborda (visible) | 595 |
| textos hermanos solapados | 521 |
| overflow cortado (x) | 385 |
| hueco entre tarjetas < 8px | 377 |
| palabras partidas (overflow-wrap/word-break) | 123 |
| columna < 25 caracteres | 112 |
| columna > 80 caracteres | 96 |
| scroll interno (x) | 9 |

## Tabla completa

| Página | Ancho | Problema | Selector | n | Valores |
|---|---|---|---|---|---|
| portada | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| portada | 1366,1440,1920,movil | columna < 25 caracteres | `main.portada-rasante > p.inicio-noche` | 4 | ~21 car/línea; ancho 380px; 3 líneas |
| portada | 1366,1440,1920,movil | interlineado < 1,25 | `div.filtro-zona-cerca > button.boton` | 4 | line-height normal / font 14.72px = 1.20; 2 líneas |
| portada | 1366,1440,1920 | textos hermanos solapados | `p.inicio-noche > span.rotulo` | 3 | con p.inicio-noche > a; solape 67x15px |
| luz | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| luz | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| luz | 1366,1440,1920,movil | interlineado < 1,25 | `li > a` | 12 | line-height normal / font 15.2px = 1.20; 2 líneas |
| luz | 1366,1440,1920,movil | overflow cortado (x) | `section.bloque-ranking > h2#donde-ir` | 4 | scrollWidth 82 > clientWidth 1; overflow-x hidden |
| luz | 1366,1440,1920,movil | interlineado < 1,25 | `div.filtro-zona-cerca > button.boton` | 4 | line-height normal / font 14.72px = 1.20; 2 líneas |
| luz | 1366,1440,1920,movil | desborda (visible) | `a.fila > span.cifra.cifra-fila` | 24 | scrollWidth 69 > clientWidth 64; overflow-x visible |
| luz-noche | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-noche | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| luz-noche | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-noche | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| luz-noche | 1366,1440,1920,movil | desborda (visible) | `a.fila > span.cifra.cifra-fila` | 12 | scrollWidth 91 > clientWidth 64; overflow-x visible |
| luz-calendario | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-calendario | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| luz-calendario | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-calendario | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| luz-calendario | 1366,1440,1920,movil | interlineado < 1,25 | `header.titular > h1` | 4 | line-height 33.6px / font 32px = 1.05; 2 líneas |
| luz-calendario | 1366,1440,1920,movil | interlineado < 1,25 | `nav.meses > a` | 44 | line-height normal / font 13.6px = 1.20; 2 líneas |
| luz-calendario | 1366,1440,1920,movil | interlineado < 1,25 | `nav.meses > a.hoy` | 4 | line-height normal / font 13.6px = 1.20; 2 líneas |
| luz-cal-mes | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-cal-mes | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| luz-cal-mes | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-cal-mes | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| luz-cal-mes | 1366,1440,1920,movil | interlineado < 1,25 | `header.titular > h1` | 4 | line-height 33.6px / font 32px = 1.05; 2 líneas |
| luz-cal-mes | 1366,1440,1920,movil | interlineado < 1,25 | `nav.meses > a` | 44 | line-height normal / font 13.6px = 1.20; 2 líneas |
| luz-cal-mes | 1366,1440,1920,movil | interlineado < 1,25 | `nav.meses > a.hoy` | 4 | line-height normal / font 13.6px = 1.20; 2 líneas |
| luz-habitual | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-habitual | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| luz-habitual | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-habitual | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| luz-habitual | 1366,1440,1920,movil | interlineado < 1,25 | `header.titular > h1` | 4 | line-height 33.6px / font 32px = 1.05; 2 líneas |
| luz-hab-mes | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-hab-mes | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| luz-hab-mes | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-hab-mes | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| luz-hab-mes | 1366,1440,1920,movil | interlineado < 1,25 | `header.titular > h1` | 4 | line-height 33.6px / font 32px = 1.05; 2 líneas |
| luz-hab-mes | 1366,1440,1920,movil | interlineado < 1,25 | `nav.selector-habitual > a` | 60 | line-height normal / font 15.2px = 1.20; 2 líneas |
| luz-hab-mes | 1366,1440,1920,movil | scroll interno (x) | `header.titular > nav.selector-habitual.meses` | 4 | scrollWidth 701 > clientWidth 380; overflow-x auto |
| luz-hab-mes | 1366,1440,1920,movil | overflow cortado (x) | `section.bloque-ranking > h2#donde-ir` | 4 | scrollWidth 82 > clientWidth 1; overflow-x hidden |
| luz-hab-mes | 1366,1440,1920,movil | interlineado < 1,25 | `div.filtro-zona-cerca > button.boton` | 4 | line-height normal / font 14.72px = 1.20; 2 líneas |
| luz-hab-mes | 1366,1440,1920,movil | desborda (visible) | `a.fila > span.cifra.cifra-fila` | 240 | scrollWidth 77 > clientWidth 64; overflow-x visible |
| luz-dia | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-dia | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| luz-dia | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-dia | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| luz-dia | 1366,1440,1920,movil | interlineado < 1,25 | `li > a` | 12 | line-height normal / font 15.2px = 1.20; 2 líneas |
| luz-dia | 1366,1440,1920,movil | overflow cortado (x) | `section.bloque-ranking > h2#donde-ir` | 4 | scrollWidth 82 > clientWidth 1; overflow-x hidden |
| luz-dia | 1366,1440,1920,movil | interlineado < 1,25 | `div.filtro-zona-cerca > button.boton` | 4 | line-height normal / font 14.72px = 1.20; 2 líneas |
| luz-dia | 1366,1440,1920,movil | desborda (visible) | `a.fila > span.cifra.cifra-fila` | 24 | scrollWidth 69 > clientWidth 64; overflow-x visible |
| luz-dia-astro | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-dia-astro | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| luz-dia-astro | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-dia-astro | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| luz-dia-astro | 1366,1440,1920,movil | interlineado < 1,25 | `li > a` | 12 | line-height normal / font 15.2px = 1.20; 2 líneas |
| luz-dia-astro | 1366,1440,1920,movil | overflow cortado (x) | `section.bloque-ranking > h2#donde-ir` | 4 | scrollWidth 82 > clientWidth 1; overflow-x hidden |
| luz-dia-astro | 1366,1440,1920,movil | interlineado < 1,25 | `div.filtro-zona-cerca > button.boton` | 4 | line-height normal / font 14.72px = 1.20; 2 líneas |
| luz-dia-astro | 1366,1440,1920,movil | desborda (visible) | `a.fila > span.cifra.cifra-fila` | 240 | scrollWidth 91 > clientWidth 64; overflow-x visible |
| luz-evento | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-evento | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| luz-evento | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-evento | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| luz-evento | 1366,1440,1920 | columna > 80 caracteres | `section.seccion > p` | 3 | ~83 car/línea; ancho 1088px; font 16.5px |
| luz-evento | 1366,1440,1920 | columna > 80 caracteres | `section.seccion > p.nota-pie` | 3 | ~121 car/línea; ancho 1088px; font 11.52px |
| luz-mas | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-mas | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| luz-mas | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-mas | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| luz-alertas | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-alertas | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| luz-alertas | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-alertas | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| luz-alertas | 1366,1440,1920,movil | interlineado < 1,25 | `header.titular > h1` | 4 | line-height 33.6px / font 32px = 1.05; 3 líneas |
| luz-alertas | 1366,1440,1920,movil | interlineado < 1,25 | `li > a.boton` | 4 | line-height normal / font 14.72px = 1.20; 2 líneas |
| luz-alertas | 1366,1440,1920 | columna > 80 caracteres | `section.seccion > p` | 3 | ~110 car/línea; ancho 1200px; font 16.5px |
| luz-alertas | 1366,1440,1920 | columna > 80 caracteres | `ul.pasos > li` | 3 | ~82 car/línea; ancho 1182px; font 16.5px |
| luz-alertas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section.seccion` | 8 | 0.0px con hermana adyacente |
| luz-metodo | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-metodo | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| luz-metodo | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-metodo | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| luz-metodo | 1366,1440,1920,movil | palabras partidas (overflow-wrap/word-break) | `li > a` | 36 | overflow-wrap anywhere; word-break normal |
| luz-metodo | 1366,1440,1920 | columna > 80 caracteres | `main.prosa > p` | 21 | ~96 car/línea; ancho 720px; font 16.5px |
| luz-metodo | 1366,1440,1920 | columna > 80 caracteres | `ul > li` | 9 | ~88 car/línea; ancho 680px; font 16.5px |
| luz-metodo | 1366,1440,1920,movil | interlineado < 1,25 | `tr > th` | 60 | line-height normal / font 11.2px = 1.20; 2 líneas |
| luz-metodo | 1366,1440,1920 | columna < 25 caracteres | `tr > th` | 9 | ~18 car/línea; ancho 347px; 3 líneas |
| luz-metodo | 1366,1440,1920 | textos hermanos solapados | `li > strong` | 3 | con li > strong; solape 190x17px |
| luz-metodo | 1366,1440,1920 | textos hermanos solapados | `li > a` | 3 | con li > strong; solape 245x17px |
| luz-metodo | 1366,1440,1920,movil | textos hermanos solapados | `td > a` | 12 | con td > small; solape 294x13px |
| luz-spot | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-spot | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| luz-spot | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-spot | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| luz-spot | 1366,1440,1920,movil | interlineado < 1,25 | `figure.veredicto-foto > figcaption` | 4 | line-height 16.8px / font 14px = 1.20; 2 líneas |
| luz-spot | 1366,1440,1920,movil | palabras partidas (overflow-wrap/word-break) | `figure.veredicto-foto > figcaption` | 4 | overflow-wrap anywhere; word-break normal |
| luz-spot | 1366,1440,1920,movil | palabras partidas (overflow-wrap/word-break) | `figcaption > a` | 4 | overflow-wrap anywhere; word-break normal |
| luz-spot | 1366,1440,1920,movil | interlineado < 1,25 | `p.enlaces > a` | 8 | line-height normal / font 14.72px = 1.20; 2 líneas |
| luz-spot | 1366,1440,1920,movil | desborda (visible) | `a > span.cifra.cifra-fila` | 16 | scrollWidth 58 > clientWidth 45; overflow-x visible |
| luz-spot | 1366,1440,1920 | columna < 25 caracteres | `li > span.porque-nombre` | 30 | ~24 car/línea; ancho 226px; 3 líneas |
| luz-spot | 1366,1440,1920 | interlineado < 1,25 | `div > h3` | 15 | line-height 23.0px / font 19.2px = 1.20; 2 líneas |
| luz-spot | 1366,1440,1920,movil | columna < 25 caracteres | `dl.datos > dd` | 20 | ~14 car/línea; ancho 183px; 4 líneas |
| luz-spot | 1366,1440,1920 | columna > 80 caracteres | `details.plegable > p.nota-pie` | 15 | ~88 car/línea; ancho 606px; font 11.52px |
| luz-spot | 1366,1440,1920 | columna < 25 caracteres | `li.mas > span` | 3 | ~24 car/línea; ancho 219px; 3 líneas |
| luz-spot | 1366,1440,1920 | scroll interno (x) | `section.seccion > div.tabla-desplaza` | 3 | scrollWidth 524 > clientWidth 420; overflow-x auto |
| luz-spot | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `span.mini-notas > span` | 87 | 6.0px con hermana adyacente |
| luz-spot | 1366,1440,1920,movil | textos hermanos solapados | `p.mejor-momento > span.hora` | 20 | con p.mejor-momento > span.relieve; solape 97x17px |
| luz-spot | 1366,1440,1920,movil | textos hermanos solapados | `li.base > span` | 114 | con li.base > span.pts; solape 31x16px |
| luz-spot | 1366,1440,1920,movil | textos hermanos solapados | `li.mas > span` | 40 | con li.mas > span.pts; solape 31x16px |
| luz-spot | 1366,1440,1920,movil | textos hermanos solapados | `li.menos > span` | 100 | con li.menos > span.pts; solape 31x16px |
| luz-spot | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `div.avisos > span.aviso` | 4 | 6.0px con hermana adyacente |
| via-lactea | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| via-lactea | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| via-lactea | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| via-lactea | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| via-lactea | 1366,1440,1920,movil | interlineado < 1,25 | `p.ejemplos > a.pastilla` | 8 | line-height normal / font 15.2px = 1.20; 2 líneas |
| via-lactea | 1366,1440,1920 | desborda (visible) | `form.consulta > label` | 3 | scrollWidth 185 > clientWidth 162; overflow-x visible |
| via-lactea | 1366,1440,1920,movil | interlineado < 1,25 | `p.consulta-acciones > button.boton.boton-principal` | 4 | line-height normal / font 14.72px = 1.20; 2 líneas |
| via-lactea | 1366,1440,1920,movil | interlineado < 1,25 | `p.consulta-acciones > button.boton` | 4 | line-height normal / font 14.72px = 1.20; 2 líneas |
| via-punto | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| via-punto | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| via-punto | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| via-punto | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| via-punto | 1366,1440,1920,movil | interlineado < 1,25 | `p.ejemplos > a.pastilla` | 8 | line-height normal / font 15.2px = 1.20; 2 líneas |
| via-punto | 1366,1440,1920 | desborda (visible) | `form.consulta > label` | 3 | scrollWidth 185 > clientWidth 162; overflow-x visible |
| via-punto | 1366,1440,1920,movil | interlineado < 1,25 | `p.consulta-acciones > button.boton.boton-principal` | 4 | line-height normal / font 14.72px = 1.20; 2 líneas |
| via-punto | 1366,1440,1920,movil | interlineado < 1,25 | `p.consulta-acciones > button.boton` | 4 | line-height normal / font 14.72px = 1.20; 2 líneas |
| via-punto | 1366,1440,1920,movil | columna < 25 caracteres | `section.dia-plan > p.vacio` | 4 | ~15 car/línea; ancho 380px; 4 líneas |
| via-punto | 1366,1440,1920 | columna > 80 caracteres | `main.buscar > p.nota-pie` | 3 | ~180 car/línea; ancho 1208px; font 11.52px |
| luz-alinear | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-alinear | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| luz-alinear | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| luz-alinear | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| luz-alinear | 1366,1440,1920,movil | interlineado < 1,25 | `p.ejemplos > a.pastilla` | 8 | line-height normal / font 15.2px = 1.20; 2 líneas |
| luz-alinear | 1366,1440,1920,movil | interlineado < 1,25 | `fieldset.selector-astro > label` | 8 | line-height normal / font 15.2px = 1.20; 2 líneas |
| luz-alinear | 1366,1440,1920 | desborda (visible) | `form.consulta > label` | 6 | scrollWidth 185 > clientWidth 162; overflow-x visible |
| luz-alinear | 1366,1440,1920,movil | interlineado < 1,25 | `p.consulta-acciones > button.boton.boton-principal` | 4 | line-height normal / font 14.72px = 1.20; 2 líneas |
| plan | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| plan | 1366,1440,1920,movil | interlineado < 1,25 | `p.consulta-acciones > button.boton.boton-principal` | 4 | line-height normal / font 14.72px = 1.20; 2 líneas |
| plan | 1366,1440,1920,movil | interlineado < 1,25 | `p.consulta-acciones > button.boton` | 4 | line-height normal / font 14.72px = 1.20; 2 líneas |
| plan | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.buscar > section.seccion` | 4 | 0.0px con hermana adyacente |
| buscar | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| buscar | 1366,1440,1920,movil | interlineado < 1,25 | `p.consulta-acciones > button.boton.boton-principal` | 4 | line-height normal / font 14.72px = 1.20; 2 líneas |
| buscar | 1366,1440,1920,movil | interlineado < 1,25 | `p.consulta-acciones > button.boton` | 4 | line-height normal / font 14.72px = 1.20; 2 líneas |
| buscar | 1366,1440,1920,movil | interlineado < 1,25 | `nav.pestanas > a` | 8 | line-height normal / font 14.08px = 1.20; 2 líneas |
| fuentes | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| fuentes | 1366,1440,1920 | columna > 80 caracteres | `main.prosa > p` | 3 | ~94 car/línea; ancho 720px; font 16.5px |
| fuentes | 1366,1440,1920,movil | interlineado < 1,25 | `tr > th` | 104 | line-height normal / font 11.2px = 1.20; 2 líneas |
| fuentes | 1366,1440,1920,movil | columna < 25 caracteres | `tr > th` | 22 | ~24 car/línea; ancho 372px; 3 líneas |
| fuentes | 1366,1440,1920 | columna > 80 caracteres | `main.prosa > p.nota-pie` | 3 | ~107 car/línea; ancho 720px; font 11.52px |
| fuentes | 1366,1440,1920,movil | textos hermanos solapados | `td > a` | 24 | con td > small; solape 294x13px |
| fauna | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| fauna | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| fauna | 1366,1440,1920,movil | desborda (visible) | `details.filtro-zona > div.filtro-zona-cuerpo` | 4 | scrollWidth 244 > clientWidth 121; overflow-x visible |
| fauna | 1366,1440,1920,movil | interlineado < 1,25 | `div.filtro-fauna > button.boton` | 4 | line-height normal / font 14.72px = 1.20; 2 líneas |
| fauna-carta | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna-carta | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| fauna-carta | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna-carta | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| fauna-cal | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna-cal | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| fauna-cal | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna-cal | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| fauna-cal | 1366,1440,1920,movil | interlineado < 1,25 | `header.titular > h1` | 4 | line-height 33.6px / font 32px = 1.05; 2 líneas |
| fauna-cal | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#diciembre` | 4 | 0.0px con hermana adyacente |
| fauna-cal | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#enero` | 4 | 0.0px con hermana adyacente |
| fauna-cal | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#febrero` | 4 | 0.0px con hermana adyacente |
| fauna-cal | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#marzo` | 4 | 0.0px con hermana adyacente |
| fauna-cal | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#abril` | 4 | 0.0px con hermana adyacente |
| fauna-cal | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#mayo` | 4 | 0.0px con hermana adyacente |
| fauna-cal | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#junio` | 4 | 0.0px con hermana adyacente |
| fauna-cal | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#julio` | 4 | 0.0px con hermana adyacente |
| fauna-cal | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#agosto` | 4 | 0.0px con hermana adyacente |
| fauna-cal | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#septiembre` | 4 | 0.0px con hermana adyacente |
| fauna-cal | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#octubre` | 4 | 0.0px con hermana adyacente |
| fauna-mas | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna-mas | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| fauna-mas | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna-mas | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| fauna-hides | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna-hides | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| fauna-hides | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna-hides | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| fauna-rarezas | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna-rarezas | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| fauna-rarezas | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna-rarezas | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#A%20Coru%C3%B1a` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Albacete` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Alicante` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Almer%C3%ADa` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Araba` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Asturias` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#%C3%81vila` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Badajoz` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Barcelona` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Bizkaia` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Burgos` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#C%C3%A1ceres` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#C%C3%A1diz` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Cantabria` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Castell%C3%B3n` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Ceuta` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Ciudad%20Real` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Cuenca` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Fuerteventura` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Gipuzkoa` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Girona` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Gran%20Canaria` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Granada` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Huelva` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Huesca` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Illes%20Balears` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Ja%C3%A9n` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#La%20Palma` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#La%20Rioja` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Lanzarote` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Le%C3%B3n` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Lleida` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Lugo` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Madrid` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#M%C3%A1laga` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Murcia` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Navarra` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Ourense` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Palencia` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Pontevedra` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Salamanca` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Segovia` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Sevilla` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Tarragona` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Tenerife` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Teruel` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Toledo` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Valencia` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Valladolid` | 4 | 0.0px con hermana adyacente |
| fauna-rarezas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section#Zamora` | 4 | 0.0px con hermana adyacente |
| fauna-normas | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna-normas | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| fauna-normas | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna-normas | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| fauna-normas | 1366,1440,1920 | columna > 80 caracteres | `blockquote > p` | 6 | ~120 car/línea; ancho 1173px; font 16.5px |
| fauna-normas | 1366,1440,1920 | columna > 80 caracteres | `section.seccion > p` | 6 | ~114 car/línea; ancho 1200px; font 16.5px |
| fauna-normas | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section.seccion` | 12 | 0.0px con hermana adyacente |
| fauna-aqui | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna-aqui | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| fauna-aqui | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna-aqui | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| fauna-aqui | 1366,1440,1920 | columna > 80 caracteres | `section.seccion > p.nota-pie` | 3 | ~129 car/línea; ancho 1200px; font 11.52px |
| fauna-aqui | 1366,1440,1920 | columna > 80 caracteres | `details.fuentes > p.nota-pie` | 3 | ~182 car/línea; ancho 1200px; font 11.52px |
| fauna-aqui | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `details.seccion > section.seccion` | 4 | 0.0px con hermana adyacente |
| fauna-lugar | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna-lugar | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| fauna-lugar | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna-lugar | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| fauna-lugar | 1366,1440,1920,movil | interlineado < 1,25 | `p.enlaces-lugar > a.boton` | 4 | line-height normal / font 14.72px = 1.20; 2 líneas |
| fauna-lugar | 1366,1440,1920 | columna > 80 caracteres | `main.calendario > p.nota-pie` | 3 | ~144 car/línea; ancho 1200px; font 11.52px |
| fauna-lugar | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > details.seccion.plegable` | 8 | 0.0px con hermana adyacente |
| fauna-evento | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna-evento | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| fauna-evento | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna-evento | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| fauna-evento | 1366,1440,1920 | columna > 80 caracteres | `section.seccion > p` | 3 | ~83 car/línea; ancho 1088px; font 16.5px |
| fauna-evento | 1366,1440,1920 | columna > 80 caracteres | `section.seccion > p.nota-pie` | 3 | ~121 car/línea; ancho 1088px; font 11.52px |
| fauna-especie | 1366,1440,1920 | interlineado < 1,25 | `nav.menu > a` | 9 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna-especie | 1366,1440,1920 | interlineado < 1,25 | `details.menu-mas > summary` | 3 | line-height normal / font 15.2px = 1.20; 3 líneas |
| fauna-especie | 1366,1440,1920 | interlineado < 1,25 | `div.menu-mas-lista > a` | 15 | line-height normal / font 14.08px = 1.20; 3 líneas |
| fauna-especie | 1366,1440,1920,movil | overflow cortado (x) | `fieldset > legend` | 4 | scrollWidth 45 > clientWidth 4; overflow-x hidden |
| fauna-especie | 1366,1440,1920,movil | interlineado < 1,25 | `p > a.boton` | 4 | line-height normal / font 14.72px = 1.20; 2 líneas |
| fauna-especie | 1366,1440,1920 | columna > 80 caracteres | `main.calendario > p.nota-pie` | 3 | ~104 car/línea; ancho 1200px; font 11.52px |
| fauna-especie | 1366,1440,1920,movil | hueco entre tarjetas < 8px | `main.calendario > section.seccion` | 4 | 0.0px con hermana adyacente |
| portada | movil | scroll interno (x) | `header.portada-cabecera > nav.cuando` | 1 | scrollWidth 427 > clientWidth 380; overflow-x auto |
| portada | movil | columna < 25 caracteres | `span.tarjeta-plan-txt > small` | 1 | ~22 car/línea; ancho 165px; 3 líneas |
| portada | movil | interlineado < 1,25 | `span.tarjeta-plan-txt > b` | 1 | line-height 24.0px / font 20px = 1.20; 2 líneas |
| portada | movil | textos hermanos solapados | `li > a` | 1 | con li > small; solape 331x15px |
| luz | movil | overflow cortado (x) | `div.fila-txt > p.por-que` | 60 | scrollWidth 406 > clientWidth 205; overflow-x hidden |
| luz | movil | interlineado < 1,25 | `div.fila-txt > h3` | 11 | line-height 23.0px / font 19.2px = 1.20; 2 líneas |
| luz | movil | interlineado < 1,25 | `details.mapa-plegable > summary` | 1 | line-height normal / font 14px = 1.20; 3 líneas |
| luz | movil | interlineado < 1,25 | `div.mapa-caja > div.mapa-vacio` | 1 | line-height normal / font 13.6px = 1.20; 30 líneas |
| luz | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| luz-noche | movil | overflow cortado (x) | `div.fila-txt > p.por-que` | 2 | scrollWidth 247 > clientWidth 197; overflow-x hidden |
| luz-noche | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| luz-calendario | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| luz-cal-mes | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| luz-habitual | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| luz-hab-mes | movil | overflow cortado (x) | `div.fila-txt > p.por-que` | 60 | scrollWidth 398 > clientWidth 205; overflow-x hidden |
| luz-hab-mes | movil | interlineado < 1,25 | `div.fila-txt > h3` | 5 | line-height 23.0px / font 19.2px = 1.20; 2 líneas |
| luz-hab-mes | movil | interlineado < 1,25 | `details.mapa-plegable > summary` | 1 | line-height normal / font 14px = 1.20; 3 líneas |
| luz-hab-mes | movil | interlineado < 1,25 | `div.mapa-caja > div.mapa-vacio` | 1 | line-height normal / font 13.6px = 1.20; 30 líneas |
| luz-hab-mes | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| luz-dia | movil | overflow cortado (x) | `div.fila-txt > p.por-que` | 60 | scrollWidth 406 > clientWidth 205; overflow-x hidden |
| luz-dia | movil | interlineado < 1,25 | `div.fila-txt > h3` | 11 | line-height 23.0px / font 19.2px = 1.20; 2 líneas |
| luz-dia | movil | interlineado < 1,25 | `details.mapa-plegable > summary` | 1 | line-height normal / font 14px = 1.20; 3 líneas |
| luz-dia | movil | interlineado < 1,25 | `div.mapa-caja > div.mapa-vacio` | 1 | line-height normal / font 13.6px = 1.20; 30 líneas |
| luz-dia | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| luz-dia-astro | movil | overflow cortado (x) | `div.fila-txt > p.por-que` | 51 | scrollWidth 247 > clientWidth 205; overflow-x hidden |
| luz-dia-astro | movil | interlineado < 1,25 | `div.fila-txt > h3` | 3 | line-height 23.0px / font 19.2px = 1.20; 2 líneas |
| luz-dia-astro | movil | interlineado < 1,25 | `details.mapa-plegable > summary` | 1 | line-height normal / font 14px = 1.20; 3 líneas |
| luz-dia-astro | movil | interlineado < 1,25 | `div.mapa-caja > div.mapa-vacio` | 1 | line-height normal / font 13.6px = 1.20; 30 líneas |
| luz-dia-astro | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| luz-evento | movil | interlineado < 1,25 | `header.ficha-cab > h1` | 1 | line-height 33.6px / font 32px = 1.05; 2 líneas |
| luz-evento | movil | overflow cortado (x) | `th > span.largo` | 4 | scrollWidth 107 > clientWidth 1; overflow-x hidden |
| luz-evento | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| luz-evento | movil | hueco entre tarjetas < 8px | `div.ficha-grid > section.seccion` | 1 | 0.0px con hermana adyacente |
| luz-mas | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| luz-alertas | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| luz-metodo | movil | interlineado < 1,25 | `main.prosa > h2#amanecer-atardecer` | 1 | line-height 26.0px / font 23.2px = 1.12; 2 líneas |
| luz-metodo | movil | palabras partidas (overflow-wrap/word-break) | `td > a` | 15 | overflow-wrap anywhere; word-break normal |
| luz-metodo | movil | palabras partidas (overflow-wrap/word-break) | `td > small` | 14 | overflow-wrap anywhere; word-break normal |
| luz-metodo | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| luz-spot | movil | interlineado < 1,25 | `dd > small.nota-dato` | 1 | line-height normal / font 14px = 1.20; 2 líneas |
| luz-spot | movil | columna < 25 caracteres | `div.avisos > span.aviso` | 1 | ~18 car/línea; ancho 342px; 3 líneas |
| luz-spot | movil | interlineado < 1,25 | `div.mapa-caja > div.mapa-vacio` | 1 | line-height normal / font 13.6px = 1.20; 21 líneas |
| luz-spot | movil | overflow cortado (x) | `th > span.largo` | 4 | scrollWidth 107 > clientWidth 1; overflow-x hidden |
| luz-spot | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| via-lactea | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| via-punto | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| luz-alinear | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| plan | movil | scroll interno (x) | `main.buscar > div.plan-resumen` | 1 | scrollWidth 600 > clientWidth 378; overflow-x auto |
| plan | movil | columna < 25 caracteres | `td > a` | 1 | ~12 car/línea; ancho 92px; 4 líneas |
| fuentes | movil | palabras partidas (overflow-wrap/word-break) | `td > a` | 26 | overflow-wrap anywhere; word-break normal |
| fuentes | movil | palabras partidas (overflow-wrap/word-break) | `td > small` | 24 | overflow-wrap anywhere; word-break normal |
| fauna | movil | columna < 25 caracteres | `a.fila-lugar-enlace > small` | 2 | ~23 car/línea; ancho 233px; 3 líneas |
| fauna | movil | columna < 25 caracteres | `a.fila-lugar-enlace > b` | 1 | ~20 car/línea; ancho 233px; 3 líneas |
| fauna | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| fauna | movil | textos hermanos solapados | `li > a` | 4 | con li > small; solape 254x15px |
| fauna-carta | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| fauna-cal | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| fauna-mas | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| fauna-hides | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| fauna-hides | movil | textos hermanos solapados | `li.tarjeta-hide > small` | 1 | con li.tarjeta-hide > small; solape 225x15px |
| fauna-rarezas | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| fauna-rarezas | movil | textos hermanos solapados | `small > span.rareza-sin-revisar` | 47 | con small > a; solape 62x15px |
| fauna-rarezas | movil | textos hermanos solapados | `small > span.rareza-confirmada` | 97 | con small > a; solape 69x15px |
| fauna-rarezas | movil | textos hermanos solapados | `li > b` | 5 | con li > i; solape 231x17px |
| fauna-normas | movil | interlineado < 1,25 | `section.seccion > h2.rotulo` | 1 | line-height 25.8px / font 22.4px = 1.15; 2 líneas |
| fauna-normas | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| fauna-aqui | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| fauna-aqui | movil | textos hermanos solapados | `li > button.enlace` | 10 | con li > small; solape 165x20px |
| fauna-aqui | movil | textos hermanos solapados | `li > a.enlace-ficha` | 11 | con li > small; solape 30x15px |
| fauna-aqui | movil | textos hermanos solapados | `li.ahora > small` | 1 | con li.ahora > span.etiqueta-ahora; solape 109x14px |
| fauna-aqui | movil | textos hermanos solapados | `p.cabeza-desglose > i` | 12 | con p.cabeza-desglose > small; solape 129x15px |
| fauna-lugar | movil | desborda (visible) | `details.seccion > ul.lista-recientes` | 1 | scrollWidth 468 > clientWidth 372; overflow-x visible |
| fauna-lugar | movil | desborda (visible) | `ul.lista-recientes > li` | 22 | scrollWidth 227 > clientWidth 178; overflow-x visible |
| fauna-lugar | movil | columna < 25 caracteres | `ul.lista-recientes > li` | 14 | ~6 car/línea; ancho 178px; 7 líneas |
| fauna-lugar | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| fauna-lugar | movil | textos hermanos solapados | `li > a` | 8 | con li > small; solape 204x15px |
| fauna-evento | movil | interlineado < 1,25 | `header.ficha-cab > h1` | 1 | line-height 33.6px / font 32px = 1.05; 2 líneas |
| fauna-evento | movil | overflow cortado (x) | `th > span.largo` | 4 | scrollWidth 107 > clientWidth 1; overflow-x hidden |
| fauna-evento | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| fauna-evento | movil | hueco entre tarjetas < 8px | `div.ficha-grid > section.seccion` | 1 | 0.0px con hermana adyacente |
| fauna-especie | movil | interlineado < 1,25 | `nav.barra-inferior > a` | 4 | line-height normal / font 11.52px = 1.20; 4 líneas |
| fauna-especie | movil | textos hermanos solapados | `li > a` | 5 | con li > small; solape 204x15px |
