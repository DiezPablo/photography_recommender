# 027 — `/luz` por momento: Amanecer, Atardecer, Noche; cerca de mí y una ficha que se lee de un vistazo

Estado: en curso (027c hecha; 027a, 027b y 027d pendientes)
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
Cuatro entregas, cada una un PR y una sesión. Orden: 027c (sin interfaz) puede ir ya; `diseno` antes de 027a y
027d; 027b después de 027a.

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
  enlazan en una línea secundaria bajo el selector (pendiente de Pablo, pregunta 1).
- Del ranking a la ficha: `/luz/spot/<id>#d<d>-<m>`. En la ficha, la tarjeta de ese día y momento lleva ese `id`
  dentro del `<details>` de su día. Al navegar a un fragmento, los navegadores actuales despliegan el `<details>`;
  con JS, un script mínimo lo abre si no lo hizo y pone ese momento en la cabecera. Sin rutas nuevas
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
  elección con 06:00, 12:00 y 22:00 de un día de diciembre y uno de junio (amanecer, atardecer y astro), y 00:30
  con el informe de ayer (`d = 1`).
- [ ] Con cookie `atardecer` a las 21:00 redirige al atardecer de mañana (`d = 1`); a las 10:00, al de hoy (test).
- [ ] e2e con `javaScriptEnabled: false`: pulsar «Noche» lleva a `/luz/dia/0/astro`, cambia el titular y el
  primer spot del ranking, y al volver a `/luz` redirige a la noche (la cookie la pone la respuesta).
- [ ] El selector marca el momento activo con `aria-current="page"`; la tabla de días conserva el momento
  (test de los `href`).
- [ ] La fila del ranking enlaza a `/luz/spot/<id>#d<d>-<m>` y, sin JS, en Chromium y WebKit, la tarjeta de ese
  momento queda visible al entrar (e2e con captura a 390×844).
- [ ] El proxy solo actúa en `/luz` y `/luz/dia/*` (`matcher` en el diff); el resto de la web no cambia.
- [ ] Sigue habiendo enlace a niebla y luna desde `/luz` (o lo que decida Pablo).

027b
- [ ] Con ubicación simulada (Playwright `geolocation`) en Madrid y 25 km, todas las filas tienen distancia ≤ 25 y
  el mapa resalta exactamente esos spots (e2e: mismos `data-spot` en la lista y en el mapa).
- [ ] El desplegable de distancia ofrece 25, 50 y 100 km.
- [ ] Sin JS hay un formulario por comunidad que lleva a `/buscar?que=luz&…&ccaa=Asturias` con el momento y el día
  de la página (e2e sin JS).

027c
- [x] Test: para las mismas entradas grabadas, `nota` y la suma del desglose son idénticas antes y después.
- [x] Test: amanecer/atardecer y astro traen siempre los factores principales, cada uno con `nombre`, `valor`
  y `estado`; un factor con −1,5 puntos o menos nunca sale `bien`.
- [x] `informe.json.gz` no crece más de un 15 % (medido en el PR: +12,9 % sobre el informe real, 2,54 → 2,87 MB).
- [x] `docs/modelos.md` recoge umbrales y factores.

027d
- [ ] La tarjeta de atardecer de un spot de prueba muestra «Mejor momento HH:MM–HH:MM» con el sol a +1° y −3°
  (test contra `horaSol` con ±1 min) y la de noche, la ventana de 3 h.
- [ ] «Previsión de las HH:MM» aparece junto a la cifra en cada tarjeta y coincide con `informe.generado`.
- [ ] «Por qué esta nota» es una lista con ✓/~/✗, nombre y valor; «Ver en puntos» despliega el desglose actual y
  funciona sin JS (e2e).
- [ ] Con un informe sin los campos de 027c, la lista sale igual, con `texto` y el signo de los puntos (test).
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

## Diseño
Hace falta **`diseno` antes de 027a y 027d**, por tres motivos:
- Cómo conviven el selector de tres momentos con la tabla de días, que hoy también filtra por momento y tiene
  «Todo», niebla y luna; y dónde van esos tres.
- La ficha cambia su orden de lectura: cabecera con «lo mejor de hoy» frente al momento por el que llegas, el
  bloque «Hoy» con las tres notas, la tarjeta con mejor momento, previsión y lista, y «Ver en puntos». En móvil,
  la tarjeta del momento tiene que verse sin desplazarse.
- Los símbolos ✓/~/✗ con texto accesible y su color en los dos temas, sin parecerse a PhotoTools+.

027b y 027c no lo necesitan.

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
  - El despliegue de `<details>` al ir a un fragmento depende del navegador: hay que probarlo en WebKit. Si no
    basta, el día del enlace se pinta abierto con CSS `:target` en una tarjeta fuera del `<details>`, a decidir
    en `diseno`.
  - 027c no puede mover ninguna nota: el test de igualdad es lo primero del PR.
  - Las horas −3°/+1° son una franja orientativa, como las horas azul y dorada que ya se enseñan; no es una
    efeméride fina (0013).
