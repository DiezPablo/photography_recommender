# Sistema de diseño de Rasante

Desde la spec 030 (rediseño de 12-2026, decisión 0033). Tokens en `src/estilos/01-tokens.css`; componentes en
`src/ui/` y `src/features/*/componentes/`. Cada spec que toque la interfaz lo cita en su sección «Diseño». Lo
que la 030 aún no haya implementado se marca «(030x)» con el PR que lo trae.

## Principios
1. **Una pregunta por pantalla y la respuesta arriba**: en 390×844, lugar + veredicto + cuándo sin desplazar.
2. **Un solo lenguaje para valorar**: la escala de cuatro peldaños y los tres estados (abajo). Forma + palabra +
   color; el color nunca va solo.
3. **Información justa** (0022-0023): un bloque entra si ayuda a decidir dónde ir o cuándo; lo que solo informa,
   en «Más datos», plegado.
4. **Sin JS y con mala cobertura** (0014): lo que decide sale en el HTML del servidor; la navegación no depende de
   hidratar; los mapas tienen alternativa en texto; nada de llamadas a terceros desde el navegador en pantallas de
   decisión.
5. **Móvil primero**; en escritorio, lista o ficha a la izquierda (620 px) y mapa fijo a la derecha.
6. **AA en los tres temas**, objetivos de 44 px, foco visible, `forced-colors`.
7. **Propio**: libro de campo (filetes finos, cifras en monoespaciada, tinta sobre papel). Nada de PhotoPills ni
   PhotoTools+: sin tarjetas por factor, sin píldoras de color, sin semáforos.

## Navegación (spec 031a, decisión 0036)
Una sola navegación en todas las páginas; el menú hace de conmutador (no hay control Luz/Fauna aparte).
- Cabecera de 56 px, una línea: logo · **Luz · Noche · Fauna · Más ▾** (escritorio) · **⌖ Cerca de mí** (botón con borde,
  44 px; con ubicación guardada dice «Cerca de ti» y su menú tiene «Ver lo cercano», «Actualizar», «Elegir provincia» y
  «Olvidar ubicación») · «Ir a un sitio» (campo a ≥ 1280 px, lupa que abre el campo por debajo) · Tema. «Más» es un
  `<details>` con la misma lista que `/mas`. Menú: 1 rem, peso 500, hueco 24 px, activo con raya de 2 px.
- Barra inferior (< 1000 px), **cinco accesos en todas las páginas**, portada incluida: Inicio · Luz · Noche · Fauna ·
  Más. 13 px (0,8125 rem), 64 px en total (relleno de 6 px + enlace de 52) + `safe-area`, fondo opaco; activo con texto 700 y raya superior de 3 px.
- Segunda capa: **pestañas** (`ui/Pestanas.tsx`, clase `.subpestanas`, 44 px, desplazables) bajo la cabecera, en el path:
  Luz = Hoy · Calendario · Lo habitual; Noche = Vía Láctea · Esta noche · Sobre un objeto; Fauna = Dónde ir · Por especie
  · Calendario. **Migas** (`ui/Migas.tsx`) en todo lo que no es entrada de pestaña (fichas, Más, `/sitios`): «Luz › Hoy ›
  <spot>», con la página actual sin enlace.
- «Más» común en `/mas` (Luz · Fauna · General); `/luz/mas` y `/fauna/mas` redirigen (308).
- **Línea de zona** (`.linea-zona`) encima de cada lista afectada, en `aria-live`: «⌖ Cerca de ti · … · ordenado por
  cercanía» o «En toda España · Cambiar zona» (0041). En Luz, con las pastillas «Por cercanía | Por nota» (`aria-pressed`) y el
  selector de distancia (25 · 50 · 100 km).
- Sin JavaScript, «Cerca de mí» es un enlace a `/zona?volver=…` (provincia o comunidad).
- Las secciones van en el **path**, no en la query: la navegación solo usa `usePathname` y sale sin JS.
- Noche es una sección de Luz, no un modo (0032).

## Color
Papel y tinta; el color se reserva para el dato. Tres temas con los mismos tokens.

| Token | Claro | Oscuro | Rojo | Uso |
|---|---|---|---|---|
| `--fondo` / `--superficie` / `--superficie-2` | `#fcfcfa` / `#fff` / `#f1f1ec` | `#151816` / `#1b1f1c` / `#232825` | `#000` / `#0d0100` / `#1a0402` | Papel, tarjetas, bandas |
| `--borde` | `#d6d8d2` | `#343a36` | `#3a0d08` | Filetes decorativos |
| `--borde-control` | `#868b85` | `#6b736d` | `#c23524` | Bordes que hay que ver (≥ 3:1) |
| `--texto` / `--texto-2` / `--texto-3` | `#1f2420` / `#4d544e` / `#5f6660` | `#e9ebe6` / `#bfc4bd` / `#9aa198` | `#ff4a36` / `#e03e2b` / `#e03e2b` | Tinta (≥ 4,5:1) |
| `--nivel-4` … `--nivel-1` | `#8a4500` `#965c00` `#7d6a45` `#6b6f6a` | `#f3b642` `#d99a3a` `#bfa67a` `#9aa198` | `#ff4a36` `#ff4a36` `#e03e2b` `#e03e2b` | Escala (≥ 4,5:1) |
| `--estado-bien` / `--estado-regular` / `--estado-mal` | `#2c7a4b` / `#4d544e` / `#ab4f39` | `#5fc48a` / `#bfc4bd` / `#e58a72` | rojo | Iconos ✓ ~ ✗ |
| `--fauna` | `#a3105f` | `#ea5aa3` | `#ff4a36` | Lo de fauna |
| `--sol` / `--luna` / `--vl` | `#a85a00` / `#4f5d7a` / `#5a3fa3` | `#f0a04a` / `#a9b7d6` / `#a98bf0` | rojo | Sol, luna, Vía Láctea (líneas e iconos) |
| `--aviso` | `#8a5a00` | `#f0b75a` | `#ff4a36` | Borde e icono de avisos |
| `--foco` | `#1f5fbf` | `#8fb8ff` | `#ff4a36` | Anillo de foco |
| `--sol-texto` | `#7a4410` | `#f6c58e` | `#ff4a36` | Texto del sol en la carta |
| `--velo` / `--sobre-foto` | `rgb(0 0 0 / 55%)` / `#fff` | igual | `rgb(0 0 0 / 80%)` / `#ff4a36` | Chip sobre una foto |
| `--dron-no` … `--dron-libre` | rojo, naranja, ocre, verde | igual | tres rojos y uno apagado | Estado del dron (solo borde y tinte, con su palabra) |

- La escala es una sola tinta en cuatro luminosidades: se lee con cualquier daltonismo y además va con forma y
  palabra. Sin tintes de fondo por nivel.
- Categorías de eventos (`--c-flora`, `--c-otono`, `--c-paisaje`, `--c-agua`, `--c-nieve`): solo bordes e iconos,
  siempre con su nombre.
- Los nombres viejos (`--acento`, `--suma`, `--n-top`, `--ocre`, `--c-fauna`, `--sombra`…) se borraron en 030k; las
  clases de nota son `n-1`…`n-4`. `e2e/contraste.spec.ts` comprueba también que el CSS no usa variables sin definir,
  alias viejos ni colores sueltos, y que en el tema rojo nada se pinta fuera del negro y el rojo.
- `e2e/contraste.spec.ts` comprueba los pares en los tres temas. Nada de colores sueltos en el CSS de una
  pantalla: si falta uno, se añade aquí y en los tokens.

## Tema
Automático (sistema) · Claro · Oscuro · **Rojo** (noche de campo: fondo negro, todo en rojo, fotos y mapas
filtrados a rojo, ningún píxel blanco, verde o azul). `ui/Tema.tsx` (030a): un `<details>` con cuatro radios; sin JS el
CSS aplica el tema con `:root:has(...)` en la página actual; con JS se guarda en `localStorage("tema")` y el
script del `<head>` lo pone en `data-tema` antes de pintar.

## Tipografía (031d2)
Archivo (eje `wdth`) y IBM Plex Mono para horas, distancias y valores.
| Token | Tamaño / interlineado | Uso |
|---|---|---|
| `--t-titulo` | `clamp(1.75rem, 6vw, 2.6rem)` / 1,15, `wdth` 75, 700, `text-wrap: balance` | `h1` |
| `--t-seccion` | 1,25 rem / 1,25, 650 | `h2` |
| (sin token) | 1,05 rem / 1,3, 650 | `h3` |
| `--t-cuerpo` | 1 rem / 1,5 | Texto |
| `--t-pequeno` | 0,875 rem / 1,45 | Metas, notas (`.nota-pie`) y `small` |
| `--t-rotulo` | 0,8125 rem (13 px) / 1,3 | `.rotulo`, `th`, barra inferior, leyendas; **nada visible por debajo** |
| `--medida` | 32em | `max-width` de `p`, `li` sin clase y `.nota-pie`: unos 70 caracteres por línea con cualquier fuente (en `ch` cambiaba con la fuente: 68ch y 62ch pasaban de 80 en la CI) |
| `--ancho-cifra-fila` | 6 rem | Columna de la cifra de la fila (031d1): cabe «Excelente» + barras pequeñas |
| `--t-cifra` | 1,75 / 2,75 rem / `clamp(3.5rem, 11vw, 5rem)`, `wdth` 72, 700 | Cifra: fila, tarjeta, veredicto |
- Controles (menús, botones, pastillas): interlineado 1,25 y `white-space: nowrap`; `.boton` mide 44 px como mínimo.
  Un `font:` abreviado reinicia el interlineado a `normal`: escríbelo siempre con `/ 1,25` o más.
- `th` y `td` a 1,35. `overflow-wrap: break-word` y `hyphens: manual` (decisión 0040): solo se parte lo que no cabe,
  nunca `anywhere`. `hyphens: auto` solo en prosa larga (`main.prosa p`, `main.prosa li`, `.entradilla`,
  `blockquote p`). Nombres, escala, horas, cifras, `th`, `h1-h3`, pastillas y botones no se parten con guion.
- Tarjetas y filas: el motivo es una frase llana de ≤ 45 caracteres, sin cifras ni `line-clamp` (`fraseFila()`; en lo
  habitual, `fraseLugar()`); los porcentajes, en la ficha. El separador « · » se escribe con `ui/Sep.tsx` (o
  `\u00a0· `) para que no abra línea. En móvil (< 600 px) la tarjeta de la portada y la fila de fauna reparten la
  columna: cifra y escala en una línea encima, nombre a todo el ancho, foto de 56 px a la derecha.
- Cifras con coma decimal («7,8»).
- Lo vigila `e2e/escritorio.spec.ts` (medidor en `e2e/util/medidor.ts`, sin excepciones) a 1366, 1440, 1920 y Pixel 7:
  scroll horizontal, texto cortado, interlineado < 1,25 (títulos `h1` ≥ 1,15), hermanos con texto cruzados, texto < 13 px,
  más de 80 caracteres por línea y tarjetas hermanas a menos de 8 px (no cuentan celdas de tabla, barras anuales ni las
  rejillas de días).

## Espacio y forma
- Escala de 4 px: `--e-1` 4 · `--e-2` 8 · `--e-3` 12 · `--e-4` 16 · `--e-5` 24 · `--e-6` 32 · `--e-7` 48. Margen
  lateral móvil 16 px; columna de lista 620 px; página máximo 1240 px (en 1920 px nada crece más).
- Pilas de secciones (`.calendario`, `.buscar`, `.ficha-grid`): `display: grid` con `gap: var(--e-5)` (24 px); tarjetas
  hermanas, al menos `--e-3`; los chips de `.mini-notas`, `--e-2`.
- Radios: `--radio-s` 2 px (casillas), `--radio` 4 px (tarjetas, botones), `--radio-pastilla` (solo pastillas de
  «¿cuándo?» y del selector de momento).
- Sin sombras en reposo; `--sombra-alta` solo para lo que flota (menús, mapa a pantalla completa).
- Sin animaciones; `prefers-reduced-motion` respetado.
- Objetivos ≥ 44×44 px (enlaces en línea, ≥ 24 px de alto). Foco: `2px solid var(--foco)`, `offset` 2 px.
- CSS en capas: `@layer tokens, base, componentes, pantallas, utilidades`. Sin estilos en línea salvo anchos
  calculados.

## Los dos lenguajes comunes
### Escala (`ui/Escala.tsx`, tabla en `features/escala.ts`)
Cuatro barras de altura creciente; rellenas las del nivel con `--nivel-<n>`, vacías con borde. Al lado, la palabra.
`role="img"`, `aria-label` «Buena (3 de 4)».
| Valoración | 4 | 3 | 2 | 1 |
|---|---|---|---|---|
| Nota de luz y nota fija de noche | ≥ 8 Excelente | ≥ 6,5 Buena | ≥ 4,5 Regular | Floja |
| Lo habitual (días buenos del mes) | ≥ 60 % | ≥ 40 % | ≥ 20 % | < 20 % |
| Cielo (La Vía Láctea aquí) | Muy bien | Bien | Regular | Mal |
| Fauna del mes en un lugar | cuartil 4 | 3 | 2 | 1 |
| Fila de días | > 60 % del máximo | > 25 % | > 0 | 0 |

### Estados (iconos SVG, nunca caracteres)
✓ a favor · ~ regular · ✗ en contra (0030) y – sin noche útil (calendarios). Forma propia, color `--estado-*`,
texto oculto («A favor: »). En calendarios: ✓ buena, ~ corta, – nada.

## Componentes
- **Cifra** (`ui/Cifra.tsx`, 030b; `.cifra-num` es el número y `.dato-mono` el dato suelto en monoespaciada de la carta): número en `--nivel-<n>` + `Escala`. Variantes `fila`, `tarjeta`, `veredicto`.
  «Lo habitual» lleva «%» y «días buenos». `aria-label` «Nota 7,8 de 10, buena».
- **ListaPorQue**: lista de 027d (✗, ~, ✓; nombre; valor en mono a la derecha; recuento visible). La usan la
  tarjeta de luz, la nota fija de noche y el cielo de la Vía Láctea.
- **SelectorMomento**: tres pastillas con icono (Amanecer, Atardecer, Noche), activa invertida + `aria-current`;
  línea secundaria (niebla, luna, todos) y fila de días con `Escala` pequeña (0029).
- **FilaSpot / FilaLugar** (031d1): rejilla `2ch · 6 rem · minmax(0, 1fr) · 56 px`; posición · cifra (número y, debajo,
  barras + palabra a 0,8125 rem, `nowrap`, sin salirse de su columna) · nombre (hasta dos líneas) · (momento) hora ·
  km o provincia · una frase llana (`fraseFila()` en `features/spots/frase.ts`, tabla fija, sin cifras, ≤ 45
  caracteres) con `line-clamp: 2` y `max-width: 60ch` · miniatura 56 px. Posición y metas en la sans con
  `tabular-nums` (nada de mono en la fila); el detalle con porcentajes va en «Por qué esta nota» de la ficha. Toda la fila es un enlace. La fila 01 lleva la foto grande encima (no hay «destacado»
  aparte). Sitios sin previsión: cifra en contorno, sin hora.
- **FiltroZona** (`features/consulta/FiltroZona.tsx`, 030d; cookie `rasante_ccaa` desde el proxy): «En toda España ▾»; sin JS, formulario GET de comunidad; con JS, cerca de mí (25 · 50 · 100 km)
  y orden.
- **Mapa** (030d, 031b, decisión 0037): uno solo en toda la web. `ui/mapa/Mapa.tsx` (caja, «Cargando mapa…», bloque sin JS)
  sobre `useMapaBase` (OpenStreetMap siempre, zoom arriba a la izquierda, «Nubes ahora», teselas solo al entrar en vista).
  Marcadores comunes en `ui/mapa/marcadores.ts`: **numerado** (26 px, `--nivel-<n>`, el número de su fila), **hueco** (sin
  previsión), **punto** (12 px, borde `--texto`: lugar con nombre, spot en una ficha de evento, tu ubicación) y **elegido**
  (anillo de 3 px `--foco`: el punto de la Vía Láctea). Lo propio de cada página va como capa encima: líneas con trazo
  propio (sol continua, puesta discontinua larga, Vía Láctea punteada, vista discontinua corta) con su leyenda dibujada; la
  cuadrícula de fauna (magenta, rayado) y el sol del día en la carta. Sin JS: coordenadas y enlaces. Maqueta de lista:
  panel o lista a la izquierda (620 px) y mapa fijo a la derecha (`.pagina-mapa`, como `.portada`); en móvil, la lista y
  debajo el mapa plegable (`MapaPlegable`). Lo usan `/luz/dia/*`, `/luz/habitual/*`, `/buscar`, `/plan`, `/fauna`
  (lugares numerados, `data-lugar`), `/fauna/carta` y las fichas.
- **Veredicto** (cabecera de ficha, sin foto de fondo): migas · tipo y provincia · nombre (+ miniatura) · caja con
  cifra, momento, mejor momento, hora de la previsión · tres motivos.
- **TiraDias**: tabla momentos × días con cifra y escala pequeñas, enlaces a `#d<d>-<m>`.
- **Aviso**: borde izquierdo de 3 px + icono por tipo (`atencion` triángulo, `protegido` hoja en escudo, `info`
  «i»), `role="note"`.
- **Respuesta de la Vía Láctea** (031c, `features/vialactea`): una frase de 1,25-1,75 rem (`h2.via-frase`, `max-width: 40ch`)
  con día, ventana, rumbo en palabras y grados, altura y «lo mejor»; debajo el **dibujo** (`Dibujo.tsx`, SVG 320 × 140,
  `role="img"` con la frase en `aria-label`): horizonte de 180° centrado en el sur (se desplaza si la ventana cae fuera),
  relieve del spot relleno, umbral de 10° discontinuo y tres puntos unidos por una línea de trazos (empieza y acaba huecos,
  lo mejor lleno), cada uno con su hora en 13 px; rumbos cada 45°. Luego luna y noche cerrada, el selector de noche
  (fecha + «Ver esa noche», ‹ anterior · siguiente ›), el veredicto del cielo aparte (no cambia el cuándo), «Otras noches
  buenas» (filas `.via-fila` de 44 px: día, ventana, rumbo, altura), «Sobre un objeto desde aquí» y el calendario en un
  `<details>` cerrado que marca la noche mostrada (`.noche-marcada`, anillo de 3 px en `--vl`). Avisos de salto
  (`.via-aviso`, borde izquierdo en `--vl`).
- **CalendarioNoches**: meses en 7 columnas (lunes primero), casillas de 44 px con número e icono de estado; hoy
  con anillo; leyenda arriba; línea de nubes por mes debajo; meses vacíos seguidos en una sola línea. Tres meses en
  móvil, doce en escritorio.
- **Agenda** (030i): eventos por fecha y semana (los que ya están en marcha, primero), con icono y nombre de categoría y «Dónde verlo →»; el enlace es el nombre y toda la fila es clicable.
- **TarjetaSeccion**: enlace-bloque con icono, título y una línea (Noche, Más).
- **Portada** (030e): `nav.cuando` con cuatro pastillas, `.tarjeta-plan` (cifra, nombre, momento, motivo, miniatura 72 px a la derecha) para luz y fauna, línea «Esta noche» y «En temporada»; lee la cookie `rasante_ccaa`.
- **Consulta y plan** (030k): `/buscar` abre con una línea de resumen («Luz · hoy · Asturias») y «Cambiar»
  (`details.cambiar`, abierto si la URL no trae consulta); `/plan` abre con una tabla resumen día × momento
  (`.plan-resumen`, escala pequeña, enlaces a `#dia-N`). Las listas de resultados de `/buscar` siguen con
  `Cifra` y `.resultados`, no con `FilaSpot`/`FilaLugar`.
- **Rótulo** (`.rotulo`) y **nota al pie** (`.nota-pie`) como antes.

## Fichas (orden fijo)
Spot de Luz: 1 Veredicto · 2 Otros días y momentos · 3 Cómo se llega · 4 La noche aquí (si aplica) · 5 Previsión
de cada día (tarjetas con ancla, datos del día plegados) · 6 Mapa · 7 Fotos · 8 Más datos del sitio (plegado) ·
9 Cerca (plegado). Sitio sin previsión y lugar de fauna, el mismo orden con sus bloques. En escritorio, 6-8 en una
columna derecha fija.

## Estados vacíos
Siempre una frase que dice qué pasa y qué hacer, con enlace: sin previsión publicada → lo habitual; día sin notas
→ otro día; filtro vacío → ampliar distancia; ubicación denegada → comunidad; sin JS en un mapa → coordenadas;
fuera de España → aviso; 404 → Hoy y Dónde ir. Tabla completa en la spec 030.

## Microcopia
Tuteo, frases cortas, sin jerga interna («ranking», «desglose», «filtro»); horas en 24 h; coma decimal; «spot» en
Luz y «lugar» en Fauna.

## Cómo podar
Antes de quitar CSS, comprueba que la clase no se compone en el código (`cat-${…}`) ni la pone una librería
(`leaflet-*`), y compara capturas de antes y después de las páginas principales (`capturas/antes/`,
`capturas/despues/`).
