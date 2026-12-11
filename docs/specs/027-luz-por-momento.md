# 027 — `/luz` por momento: Amanecer, Atardecer, Noche; cerca de mí y una ficha que se lee de un vistazo

Estado: aprobada (027c fusionada; 027a y 027d, con el «Encargo de diseño» de abajo)
Modo: Luz
Situación del fotógrafo: una tarde (también la víspera de un finde)

## Problema
Quien abre `/luz` quiere saber adónde ir **en el próximo momento** (esta tarde, mañana al amanecer, esta noche),
cerca de donde está. Hoy `/luz` abre en «Lo mejor de hoy» mezclando cinco momentos, el filtro por comunidad y
distancia solo existe con JavaScript y el mapa no sigue al filtro. En la ficha, la nota se explica con un desglose
en puntos que hay que leer entero, no dice a qué hora empieza y acaba lo bueno ni de cuándo es la previsión.
Viene de comparar con PhotoTools+ («Mejor momento», «Actualizado a las…», factores con ✓): se toma la idea, no
su texto ni su diseño.

## Alcance
Cuatro entregas, cada una un PR y una sesión. Orden: 027c (hecha); 027a y 027d siguen el «Encargo de diseño»
de esta spec; 027b después de 027a.

### 027a — Selector de momento (decisión 0029)
- Arriba en `/luz`, tres enlaces **Amanecer | Atardecer | Noche** (`<a>`, sin JS). Cambian ranking, mapa,
  destacado, titular y nota. Noche = la nota `astro` que ya hay.
- La URL del estado es la que ya existe y es estática: `/luz/dia/<d>/amanecer|atardecer|astro`. La tabla de días
  (`Almanaque`) cambia el día sin perder el momento.
- `/luz` sin más redirige (307, `no-store`) con un `proxy.ts` de Next 16 limitado a `/luz` y `/luz/dia/:d/:m`:
  - Si hay cookie `rasante_momento` (lo último elegido): la **próxima** vez que toca ese momento (hoy si no ha
    pasado, si no mañana).
  - Sin cookie: el próximo momento por la hora de España peninsular: antes de la salida del sol + 30 min →
    amanecer de hoy; antes de la puesta + 30 min → atardecer de hoy; después → noche de hoy. Salida y puesta con
    `lib/sol.ts` en el centro peninsular.
  - El día `d` se calcula contra la fecha del informe (`fechas[0]`), que el proxy conoce por una constante del
    build (cada actualización de datos redespliega); nunca lee el informe en cada petición.
  - Al servir `/luz/dia/<d>/<m>` con uno de los tres momentos, el proxy pone la cookie (`SameSite=Lax`, 60 días,
    sin datos personales). Funciona sin JS porque la pone la respuesta, no un script.
- Niebla, luna y «Todo» salen del selector: siguen en sus URLs (las usan `/buscar`, el plan y enlaces viejos) y se
  enlazan en una línea secundaria bajo el selector (pregunta 1, resuelta).
- Del ranking a la ficha: `/luz/spot/<id>#d<d>-<m>`. En la ficha, la tarjeta de ese día y momento lleva ese `id`
  dentro del `<details>` de su día. Al navegar a un fragmento, los navegadores actuales despliegan el `<details>`;
  con JS, un script mínimo lo abre si no lo hizo y lo vuelve a centrar (la cabecera no cambia: al ir al fragmento
  queda fuera de la vista; ver «Encargo de diseño»). Sin rutas nuevas
  (cada ficha ×3 por ISR no compensa, decisión 0002).

### 027b — Cerca de mí
- En `/luz` (con JS): «Cerca de mí» pide la ubicación y filtra a **25, 50 o 100 km** (por defecto 100, como en
  el recorrido 1 de `modos.md`), con la distancia en cada fila y el orden por nota (o por cercanía). Fuera
  200, 400 y «cualquier distancia»; «Olvidar ubicación» vuelve a toda España.
- **El mapa sigue al filtro**: resalta los mismos spots que la lista y encuadra el radio. Hoy marca el top nacional.
- Sin ubicación: por comunidad. Con JS, el desplegable que ya hay. **Sin JS**, un formulario `GET` a `/buscar`
  (`que=luz&cuando=<fecha del día>&momento=<amanecer|atardecer|noche>&ccaa=…`), que ya funciona sin JS (spec 012).
- El momento elegido y la ubicación se mantienen al cambiar de momento o de día (ya están en el navegador).

### 027c — Cada factor con nombre, valor y estado (pipeline; decisión 0030)
- `notas/base.py`: cada factor puede llevar `nombre` (corto: «Nubes bajas»), `valor` (texto corto: «40 %»,
  «3,1 km», «zona 3») y `estado` (`bien` | `regular` | `mal`). El `texto` y los `puntos` no cambian.
- `estado` sale de cuánto deja el factor respecto a su rango, no de los puntos sueltos:
  - en los pasos multiplicativos (`Acumulador.paso`), del cociente después/antes: ≥ 0,9 bien, ≥ 0,6 regular,
    si no, mal;
  - en los aditivos (lienzo, Vía Láctea, reflejos), de la fracción de su máximo: ≥ 2/3 bien, ≥ 1/3 regular,
    si no, mal.
- En `notas/luz.py` (amanecer y atardecer) y `notas/noche.py` (astro), los factores principales **salen siempre**,
  aunque sumen 0: lienzo, camino del sol, nubes bajas, aire, lluvia, visibilidad y relieve (si se conoce); nubes en
  la ventana, luna, transparencia, contaminación lumínica, cúpula, rachas y Vía Láctea. Así «Lluvia 0 %» aparece
  con ✓ y la lista no solo enseña lo que resta.
- Niebla y luna, sin tocar: la web les deduce el estado del signo de los puntos.
- **Las notas no cambian** (decisión 0004): mismos valores y la misma suma del desglose.
- Umbrales y lista de factores, en `docs/modelos.md`.

### 027d — Ficha más clara
- Tarjeta de cada momento (la de `Desglose`):
  - **Mejor momento** con inicio y fin: amanecer de −3° a +1° de altura del sol, atardecer de +1° a −3° (con
    `horaSol` de `lib/sol.ts`, en la hora del spot). Si el relieve tapa el sol a esa altura, al lado, «asoma tras
    el relieve a las …», un dato que ya existe. Noche: la mejor ventana de 3 h del modelo (`modelo.ventana`).
  - **«Previsión de las HH:MM»** junto a la cifra, con `informe.generado` en la zona del spot. Si la fecha de
    la previsión no es la del primer día del informe, lleva también la fecha («del 10 dic, 17:20»).
  - **«Por qué esta nota»**: lista con ✓ / ~ / ✗, nombre y valor de cada factor; el símbolo lleva texto
    accesible («a favor», «regular», «en contra»), no solo color. Primero los ✗, luego los ~ y luego los ✓.
  - **«Ver en puntos»** (`<details>`, sin JS): el desglose actual, que suma exactamente la nota (0003).
- Sin `nombre`, `valor` o `estado` (informe anterior a 027c, niebla, luna) se usa el `texto` y el signo de los
  puntos (+0,3 o más ✓; −0,3 o menos ✗; entre medias ~).
- **Fuera de alcance** (las cuatro entregas): la sección sencilla de Vía Láctea (spec 029); notas, pesos o
  momentos nuevos; «hace N h» calculado en el navegador; ubicación sin JS; distancia por carretera; copiar textos,
  iconos o maquetación de PhotoTools+.

## Criterios de aceptación
027a
- [ ] `/luz` sin cookie responde 307 a `/luz/dia/0/<m>` con `m` según la hora: test unitario de la función de
  elección con 06:00, 12:00 y 23:00 de un día de diciembre y uno de junio (amanecer, atardecer y astro), con
  22:00 de junio todavía atardecer (puesta + 30 min), y 00:30 con el informe de ayer (`d = 1`). Estos tests
  (`e2e/luz-momento.spec.ts`) solo corren con `npx playwright test`, no con `make check`.
- [ ] Con cookie `atardecer` a las 21:00 en diciembre redirige al atardecer de mañana (`d = 1`); a las 10:00, al de hoy (test).
- [ ] e2e con `javaScriptEnabled: false`: pulsar «Noche» lleva a `/luz/dia/0/astro`, cambia el titular y el
  primer spot del ranking, y al volver a `/luz` redirige a la noche (la cookie la pone la respuesta).
- [ ] El selector marca el momento activo con `aria-current="page"`; la tabla de días conserva el momento
  (test de los `href`).
- [ ] La fila del ranking enlaza a `/luz/spot/<id>#d<d>-<m>` y, sin JS, en Chromium y WebKit, la tarjeta de ese
  momento queda visible al entrar (e2e con captura a 390×844).
- [ ] El proxy solo actúa en `/luz` y `/luz/dia/*` (`matcher` en el diff); el resto de la web no cambia.
- [ ] Bajo el selector, una línea con enlaces a niebla, luna y «Todos los momentos» del mismo día
  (`/luz/dia/<d>/niebla|luna|todos`; test de los `href`); en esas páginas ningún botón del selector lleva
  `aria-current` y el enlace secundario sí.
- [ ] La tabla de días es una sola fila con los días del momento activo (test: 7 enlaces con `aria-current` en el
  día de la URL); en 390×844 el selector, la línea secundaria y la fila de días caben enteros sin desplazamiento
  horizontal (e2e: `scrollWidth <= clientWidth` de `main`).

027b
- [ ] Con ubicación simulada (Playwright `geolocation`) en Madrid y 25 km, todas las filas tienen distancia ≤ 25 y
  el mapa resalta exactamente esos spots (e2e: mismos `data-spot` en la lista y en el mapa).
- [ ] El desplegable de distancia ofrece 25, 50 y 100 km.
- [ ] Sin JS hay un formulario por comunidad que lleva a `/buscar?que=luz&…&ccaa=Asturias` con el momento y el día
  de la página (e2e sin JS).

027c
- [ ] Test: para las mismas entradas grabadas, `nota` y la suma del desglose son idénticas antes y después.
- [ ] Test: amanecer/atardecer y astro traen siempre los factores principales, cada uno con `nombre`, `valor`
  y `estado`; un factor con −1,5 puntos o menos nunca sale `bien`.
- [ ] `informe.json.gz` no crece más de un 15 % (medido en el PR).
- [ ] `docs/modelos.md` recoge umbrales y factores.

027d
- [ ] La tarjeta de atardecer de un spot de prueba muestra «Mejor momento HH:MM–HH:MM» con el sol a +1° y −3°
  (test contra `horaSol` con ±1 min) y la de noche, la ventana de 3 h.
- [ ] «Previsión de las HH:MM» aparece junto a la cifra en cada tarjeta y coincide con `informe.generado`.
- [ ] «Por qué esta nota» es una lista con ✓/~/✗, nombre y valor; «Ver en puntos» despliega el desglose actual y
  funciona sin JS (e2e).
- [ ] Con un informe sin los campos de 027c, la lista sale igual, con `texto` y el signo de los puntos (test).
- [ ] Cada fila de la lista lleva un icono SVG `aria-hidden` y un texto oculto «A favor», «Regular» o «En contra»
  (test del HTML), y encima, el recuento visible («2 en contra · 1 regular · 5 a favor»).
- [ ] Al entrar sin JS por `#d<d>-<m>` a 390×844, la cabecera de la tarjeta, «Mejor momento», «Previsión de las…»
  y los tres primeros factores quedan dentro de la ventana, por encima de la barra inferior (e2e con `boundingBox`,
  Chromium y WebKit).
- [ ] Los estados vacíos de la tabla de «Encargo de diseño» (sin ventana, sin `generado`, niebla/luna, lista vacía)
  tienen un test cada uno.
- [ ] Capturas móvil y escritorio de ficha y `/luz` en `capturas/`.

## Datos
- **Ya existen**: notas por día y momento con desglose (`informe.json`: `notas[m].desglose`, `modelo.ventana` de
  astro), horas del sol y relieve (`dia.sol`), `informe.generado` (ISO con minutos, hora de Madrid), `ccaa`, `lat` y
  `lon` de cada spot, el JSON del ranking completo por día y momento (`/luz/datos-ranking/<d>/<tipo>`), `horaSol`
  y `distanciaKm` en `lib/`, `/buscar` con `ccaa` y `momento` (que ya usa amanecer, atardecer y noche).
- **Faltan** (solo 027c): `nombre`, `valor` y `estado` en los factores de luz y noche, y los factores que hoy no se
  escriben cuando suman 0. Ninguna fuente nueva ni llamada nueva a APIs. Tamaño: algo más en `informe.json`
  (tope del 15 %). Las páginas por momento ya se prerenderizan; no se añaden páginas.
- **No hace falta en el pipeline**: el mejor momento (−3°/+1°), que se calcula en el build con `lib/sol.ts`, y la
  fecha del informe para el proxy, que es una constante del build.

## Preguntas (resueltas, 11-12-2026; Pablo delegó en el coordinador)
1. ¿Dónde van niebla, luna y «Todo»? → Fuera del selector, en una línea secundaria de enlaces bajo él.
2. ¿Qué abre `/luz` sin JS y con cookie? → La próxima vez del momento recordado (hoy si no ha pasado, si no mañana).
3. ¿Umbrales de ✓/~/✗? → Los de la decisión 0030, tal cual (ya en `docs/modelos.md` con 027c).

## Encargo de diseño (027a y 027d)
No hay agente `diseno`: esto es el diseño. Se parte de los componentes y tokens actuales, sin tokens nuevos
de color. Medidas de referencia: móvil 390×844 con cabecera fija de 56 px y barra inferior de 68 px (< 900 px);
escritorio ≥ 1000 px con la columna de 520-620 px y el mapa fijo a la derecha (`04-portada.css`).

### 1. `/luz`: selector, línea secundaria y fila de días (027a)
- Un solo bloque de controles, **lo primero de `/luz`** en móvil y escritorio (en móvil, `order: 0`, antes del
  titular; en escritorio, primero en `.columna`): `<nav class="momentos" aria-label="Momento y día">` con, en
  este orden:
  1. **Selector** (`SelectorMomento.tsx`, nuevo, de servidor, sin JS): `<ul>` de tres `<a>` a
     `/luz/dia/<d>/amanecer|atardecer|astro`, cada uno con su icono (`IconoAmanecer`, `IconoAtardecer`,
     `IconoNoche`, `aria-hidden`) y su nombre corto (`NOMBRE_CORTO`: «Amanecer», «Atardecer», «Noche»). Rejilla de
     3 columnas iguales, alto mínimo 44 px. Activo: `aria-current="page"`, texto en `--texto` y peso 700 y una
     raya inferior de 2 px en `--texto` (no solo color); inactivos en `--texto-2`. Fondo `--superficie-2` en
     el activo, como `.alm-dia[aria-current]`. Sin horas en los botones (cada spot tiene la suya en el ranking).
  2. **Línea secundaria** (`<p class="momentos-mas">`), 0,82 rem en `--texto-2`: «Más: Niebla y mar de nubes ·
     Salida o puesta de luna · Todos los momentos», enlaces subrayados a `/luz/dia/<d>/niebla|luna|todos` (mismo
     día). Alto de cada enlace ≥ 24 px. En esas tres páginas el selector no marca nada y el enlace de la línea
     lleva `aria-current="page"` y peso 700.
  3. **Fila de días** (`Almanaque`, simplificado): una sola fila con los 7 días del filtro activo; desaparecen la
     columna de tipos (`.alm-tipo`) y las filas de los otros momentos (los cambia el selector). Encima, un rótulo
     visible «Spots con 8 o más» (sustituye a `.alm-esquina`). Cada celda es un único enlace a
     `/luz/dia/<i>/<filtro>` con el día arriba (`etiquetaDia().corto`: «Hoy», «Mañana», «Vie»…; «Mañana» se
     pinta como «Mañ<span class="largo">ana</span>» y `.largo` se oculta con CSS en < 420 px) y debajo la cifra (nº de spots ≥ 8, o la mejor nota en `.alm-mejor` si son 0), con el tinte de
     `nivel()`. Alto 56 px; 7 columnas `minmax(0, 1fr)`, sin desplazamiento horizontal a 390 px. El día de la
     URL: `aria-current="page"` y el anillo de `.alm-celda.actual`. `aria-label` como hoy («Atardecer, jueves
     11 dic: 12 spots excelentes»). Sin datos: `<span class="alm-celda vacia">` con «·» y `aria-label` «sin
     previsión».
- Debajo, sin cambios de orden: titular (h1 «Atardecer, hoy», «Noche y Vía Láctea, mañana»…), aviso de aurora,
  destacado, «Lo habitual de cada mes», temporada, mapa (móvil) y ranking.
- `rutaDia(d, f)` devuelve siempre `/luz/dia/<d>/<f>` (ya no `/luz` para hoy y «todos»: `/luz` redirige). La
  página `/luz/dia/0/todos` ya se genera.
- Fila del ranking: el enlace pasa a `/luz/spot/<id>#d<d>-<m>` (con «Todos», el `m` de la fila).

### 2. Ficha: orden y tarjeta del momento (027a el ancla; 027d la tarjeta)
**Orden de la ficha** (móvil y escritorio): migas → cabecera con foto → datos del sitio (`.ficha-cab`) → «Hoy» →
**«Previsión día a día» (`section.dias`), que sube aquí** → plan del día → mapa y fotos (`.ficha-grid`) → clima,
fauna y eventos cerca. Motivo: nada que cargue tarde (mapa Leaflet, galería) queda por encima de las tarjetas, y
WebKit no tiene anclaje de desplazamiento; si crece algo encima, la tarjeta del fragmento se movería.
- En móvil (< 760 px) la cabecera con foto baja de `min-height: 280px` a 200 px.
- «Hoy» enlaza a `#d0-<m>` (antes `#nota-<m>`). La cabecera («Lo mejor de hoy») no cambia con el fragmento.

**Ancla**: cada `Desglose` lleva `id="d<d>-<m>"` en todos los días y momentos. `scroll-margin-top`: 68 px en
< 760 px y 130 px en escritorio (regla `.ficha .nota-tarjeta[id]`, que gana a `.ficha [id]`). `:target` la marca
con un contorno de 2 px en `--texto` y `outline-offset: 4px`.
**Apertura del día sin JS**, por este orden:
1. `<details class="dia">` nativo: los navegadores actuales lo despliegan al ir a un fragmento de dentro.
2. Siempre, como red: `details.dia:has(.nota-tarjeta:target)::details-content { content-visibility: visible;
   block-size: auto; }` (inocua donde ya se abrió).
3. Si el e2e de WebKit sin JS sigue fallando con 1 y 2: los días 0 y 1 se pintan con `open` (son casi todos los
   enlaces del ranking) y se anota en el PR. No se inventa otra estructura.
Con JS: `AbrirFragmento.tsx` (cliente, sin dependencias) en carga y en `hashchange` pone `open` al `<details>`
del destino y hace `scrollIntoView({ block: "start" })`.

**Tarjeta del momento** (`Desglose`), de arriba abajo; en 390 px de ancho, hasta el tercer factor cabe en unos
330 px y la tarjeta entera de luz (7 factores) en unos 470, dentro de los ~720 px útiles entre cabecera y barra:
1. Rótulo pequeño con el día: «Hoy · jueves 11 dic» (`etiquetaDia`): al llegar por fragmento, el `summary` del
   día queda fuera de la vista.
2. Cabecera actual: `Cifra` grande + `h3` del momento; debajo, en una línea, la calificación («Buena») ·
   **«Previsión de las 06:40»** (hora en `--f-datos`, color `--texto-3`); si la fecha de `generado` no es
   `fechas[0]`: «Previsión del 10 dic, 17:20». Sustituye al `subtitulo` de hora (`horaDe`), que sigue en los
   paneles de datos del día.
3. **Mejor momento** en una línea propia, peso 600: «Mejor momento 17:58–18:21» (horas en `--f-datos`); si hay
   relieve, detrás en `--texto-2`: «· asoma tras el relieve a las 18:05» (amanecer) o «se oculta tras el relieve
   a las 18:05» (atardecer). Noche: «Mejor momento 22:10–01:10» con `modelo.ventana`.
4. Confianza (la línea actual, si la hay).
5. **«Por qué esta nota»** (`h4`, tamaño de `.rotulo`) y a su derecha, en `--texto-2`, el recuento visible
   «2 en contra · 1 regular · 5 a favor» (omite los grupos a cero). Lista `<ul class="porque">`, sin el factor
   base (`desglose[0]`), ordenada ✗, ~, ✓ y, dentro de cada grupo, por |puntos| de mayor a menor.
6. **«Ver en puntos»**: `<details class="plegable">` con `summary` «Ver en puntos» y dentro el `ul.desglose`
   actual sin tocar (barras, signos y total).

### 3. ✓ / ~ / ✗ accesibles y propios
- Fila de `.porque`: rejilla `16px 1fr auto`, una línea, alto ≥ 32 px, separador de 1 px como `.desglose li`:
  `<li data-estado="bien|regular|mal">` → icono → `<span class="sr">A favor: </span>` (o «Regular: », «En contra: »)
  → nombre en `--texto` → valor alineado a la derecha en `--f-datos`, `--texto-2`. Un lector lee «A favor: Lluvia,
  0 %».
- Iconos: tres SVG nuevos en `ui/Iconos.tsx` con el mismo trazo que los demás (`IconoBien` marca de
  verificación, `IconoRegular` tilde ondulada, `IconoMal` aspa), 16 px, `currentColor`, `aria-hidden="true"`,
  `focusable="false"`. No caracteres ✓ ~ ✗ en el texto (dependen de la fuente y los lectores los leen mal).
  Tres formas distintas: se distinguen sin color y en alto contraste del sistema (`forced-colors`).
- Color solo en el icono: bien `--suma`, mal `--resta`, regular `--texto-2` (neutro, sin ámbar: no es un
  semáforo). Contraste de esos tokens sobre `--fondo`: claro 5,1 / 4,9 / 7,6; oscuro 8,3 / 6,9 / 10; todos por
  encima de 3:1 (no texto) y de 4,5:1. El nombre y el valor nunca cambian de color.
- Para no parecerse a PhotoTools+: sin círculos ni píldoras rellenas, sin fondos de color por fila, sin barras en
  la lista (las barras quedan en «Ver en puntos»), sin tarjetas por factor; textos propios («Por qué esta nota»,
  «a favor / regular / en contra», «Mejor momento» es la única expresión común). Estilo de libro de cuentas:
  filas finas, cifras en monoespaciada, como el resto de Rasante.

### 4. Estados vacíos y sin datos
| Caso | Qué se ve |
|---|---|
| Sin informe publicado | `/luz/dia/*`: el «Aún no hay datos publicados…» actual, sin selector ni fila de días. El proxy, sin la constante de fecha del build, no redirige: sirve `/luz` (respaldo). |
| La fecha elegida por el proxy no está en el informe (informe viejo) | Redirige a `/luz/dia/0/<m>`; el rótulo del titular ya dice la fecha. |
| Ningún spot con nota en ese día y momento | Celda «·» en la fila de días; ranking: «Sin previsión de atardecer para el viernes 13. Prueba otro día.» y el mapa sin puntos. |
| Ficha: el día no tiene ese momento | No hay tarjeta ni ancla; el fragmento no lleva a nada y la ficha abre arriba (el ranking nunca enlaza a eso). |
| Noche sin `modelo.ventana` | Sin línea «Mejor momento»; nada inventado. |
| Niebla y luna | Sin «Mejor momento» (fuera de alcance); lista con `texto` y el signo de los puntos. |
| Sin `informe.generado` | Sin «Previsión de las…». |
| Factor sin `valor` | Solo el nombre (o el `texto`). |
| Lista vacía (solo el factor base) | Sin «Por qué esta nota»; «Ver en puntos» se pinta con `open`. |
| Sin previsión hoy en la ficha | El «Sin previsión para hoy…» actual de la cabecera; sin bloque «Hoy». |

027b y 027c no necesitan diseño.

## Notas de implementación
- Ficheros previsibles: `src/proxy.ts` (nuevo), una constante del build con `fechas[0]` (desde el prebuild),
  `features/spots/componentes/{VistaDia,Almanaque,Ranking,MapaSpots,Desglose}.tsx`, `features/spots/modelo.ts`
  (tipo `Factor`), `app/luz/spot/[id]/page.tsx`, `rasante/notas/{base,luz,noche}.py` y sus tests,
  `docs/modelos.md`, `src/CLAUDE.md` (el proxy).
- Riesgos:
  - Si el proxy falla, `/luz` debe seguir mostrando algo: su `page.tsx` queda como respaldo (atardecer de hoy).
  - Hora: Vercel corre en UTC; la elección se hace en `Europe/Madrid`. Canarias recibe la regla peninsular, con
    una hora de diferencia (aceptable; el ranking es nacional).
  - Informe de ayer de madrugada (la previsión sale entre las 5 y las 7): `d` sale de la fecha, no se da por
    hecho que `d = 0` es hoy.
  - Caché: la redirección de `/luz` con `no-store`; las páginas `/luz/dia/*` siguen estáticas, y el proxy solo
    añade `Set-Cookie`.
  - El despliegue de `<details>` al ir a un fragmento depende del navegador: hay que probarlo en WebKit. Qué
    hacer si no basta está fijado en «Encargo de diseño», punto 2.
  - Ficheros nuevos del diseño: `features/spots/componentes/{SelectorMomento,AbrirFragmento}.tsx`, tres iconos
    en `ui/Iconos.tsx`; estilos en `04-portada.css` (selector y fila de días) y `07-ficha.css` (tarjeta y
    `.porque`).
  - 027c no puede mover ninguna nota: el test de igualdad es lo primero del PR.
  - Las horas −3°/+1° son una franja orientativa, como las horas azul y dorada que ya se enseñan; no es una
    efeméride fina (0013).
