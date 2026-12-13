# 031 — Segunda vuelta del rediseño: moverse fácil, «cerca de mí» a la vista, la Vía Láctea respondida, un solo mapa y escritorio sin apelotonar

Estado: hecha (cierre 13-12-2026; Pablo pidió la segunda vuelta el 12-12-2026; trabajo autónomo, preguntas al final)
Nota: no confundir con `031-incidencia-prevision-parada.md` (otra spec con el mismo número, ya hecha); esta es `031-rediseno-navegacion.md`.
Modo: ambos
Situación del fotógrafo: una tarde · un finde · un viaje · un evento

## Problema
La 030 ordenó cada pantalla, pero Pablo la ha usado y lo dice claro:
1. «En PC hay cosas que no se ven especialmente bien: se apelotonan las palabras de vez en cuando.»
2. «Lo de que me dé la información de cerca de mí con geolocalización no lo encuentro.»
3. «La parte de la Vía Láctea tampoco me parece especialmente clara: si quiero coger un punto X y ver dónde se ve el
   núcleo galáctico, qué día y a qué hora.»
4. «El workflow de movimiento por la web no me parece sencillo. Rediseña con foco en que sea sencillo moverse por los
   menús y entrar fácil a cada sitio.»
5. «No entiendo por qué la parte de Fauna tiene un mapa diferente del resto; me ralla bastante verlo así.»

Lo que hay detrás (capturas y mediciones de producción del 12-12-2026 en `docs/diseno/031/antes/`, PR #72):
- **Navegación por modos**: la portada no tiene menú (solo el conmutador Luz/Fauna); cada modo tiene sus cuatro
  secciones y para saltar de uno a otro hay que volver a empezar. La Vía Láctea con un punto está a **4 toques** de la
  portada; «Qué veo aquí» de fauna, a 3; Sobre un objeto, a 3. No hay migas en la Vía Láctea ni en Sobre un objeto.
- **«Cerca de mí» escondido**: en Luz vive dentro del `<details>` «En toda España» (`FiltroZona`), cerrado; en la
  captura de `/luz` a 1440 px solo se lee «En toda España» en negrita, sin botón. En la portada, al final («Elige tu
  zona»). Solo en `/fauna` es un botón visible. Además `/fauna/aqui` se titula «Cerca de mí» y es otra cosa (qué veo
  en un lugar un día): dos «Cerca de mí» distintos.
- **La Vía Láctea no contesta «cuándo»**: `/luz/via-lactea?punto=40.4168,-3.7038` (Madrid) dice «Se ve mal» y «En los
  próximos doce meses no hay noches buenas desde aquí», y el calendario sale entero en «—». Es porque `colorDe()`
  pinta de gris cualquier noche si el cielo es «mal»: el cielo malo tapa la respuesta astronómica (qué noche, a qué
  hora, hacia dónde). Y aun en un sitio bueno, la respuesta son rachas («del 3 al 14 de junio, de 23:40 a 4:10») y un
  calendario de doce meses; la dirección y la altura solo salen al abrir una noche.
- **Dos mapas**: `/fauna/carta` usa el topográfico del IGN a pantalla completa, con su panel lateral, su hoja
  arrastrable en el móvil y sus propios marcadores; el resto de la web (Luz, fichas de fauna, eventos, hides) usa
  OpenStreetMap en una columna con marcadores numerados. `/fauna` (Dónde ir) ni siquiera tiene mapa.
- **Escritorio apelotonado**: 1 401 casos de interlineado < 1,25, 595 desbordes visibles, 521 solapes de textos
  hermanos, 385 cortes (`mediciones.md`). El más visible: en el ranking de Luz la palabra «Regular» de la cifra se
  monta sobre el nombre del spot (`.cifra-fila`, 64 px de columna para 69-91 px de contenido). Pablo lo vio en `/luz`
  a escritorio y en oscuro (filas 01-04: Cala d'Hort 6,5 Buena, Puig des Savinar 6,1 Regular, Cala Comte 4,9 Regular,
  Faro de Punta Martiño 4,5 Regular), con tres cosas más en la misma fila: el motivo (`.por-que`) cortado a media
  palabra por la derecha; el motivo en jerga del modelo («Lienzo escaso de nubes altas/medias (29 % sobre ti y hacia
  el sol)»); y la hora en monoespaciada («17:33») junto a la sans, que hace la línea irregular.

Para la visión («dime cuándo tienes tiempo y qué te apetece, y te digo a dónde ir») sobra camino: cada respuesta
principal tiene que estar a uno o dos toques, desde cualquier página.

## Alcance
- Navegación nueva, una sola para toda la web, derivada de los recorridos (abajo), con «Cerca de mí» siempre visible.
- `/luz/via-lactea` responde primero con una frase y un dibujo: qué noche, de qué hora a qué hora, hacia dónde y a qué
  altura; el cielo del sitio, aparte.
- Un solo mapa: la carta de fauna pasa al componente, teselas, controles y marcadores comunes; `/fauna` gana su mapa.
- Escritorio (1366, 1440, 1920) sin solapes ni desbordes, con una prueba Playwright que lo vigila.
- Cinco PR: 031d1 la fila del ranking (prioridad alta, puede ir primero) · 031a navegación y cerca de mí · 031b mapa
  único · 031c Vía Láctea · 031d2 tipografía y escritorio.
- **Fuera de alcance**: datos y pipeline (no cambia nada en `rasante/`); notas y umbrales; el selector de momento de
  la 0029; buscador de texto libre global (sí un «Ir a un sitio» por nombre, ver 031a); geocodificación inversa
  («estás en…»): no hay servicio sin backend y no se pide a terceros la ubicación del usuario; el arco de la Vía
  Láctea, encuadres o realidad aumentada (0031); `docs/diseno/sistema.md` (se actualiza en cada PR de implementación).

## Recorridos

Cómo se cuenta: un toque es un clic o un toque en un enlace, botón o pestaña; el permiso de ubicación del navegador
cuenta aparte («+ permiso»), y escribir un nombre o unas coordenadas no cuenta como toque (el envío sí). «Antes» sale
de `mediciones.md` (rutas medidas desde la portada) y de las capturas; «desde otra página» es el peor caso razonable
(estar en el otro modo o en una ficha). **Objetivo: ≤ 2 toques desde cualquier página.**

| # | Tarea | Antes, desde la portada | Antes, desde otra página | Después, desde cualquier página |
|---|---|---|---|---|
| R1 | Dónde voy hoy cerca de mí | Luz: no se puede (la portada solo usa la comunidad); Luz (1) → «En toda España» (2) → «Cerca de mí» (3) + permiso → «Por cercanía» (4). Fauna: Fauna (1) → «Cerca de mí» (2) + permiso | desde una ficha de spot: Luz (1) → 2-4 igual | **1** + permiso la primera vez: «⌖ Cerca de mí» de la cabecera. Con la ubicación ya guardada, 0: la portada, `/luz` y `/fauna` ya salen ordenadas por cercanía |
| R2 | Qué tal el atardecer o el amanecer en un sitio | Luz (1) → buscarlo en la lista de 20 o en el mapa (2 si sale; si no, acercar el mapa: 3-5) | igual + 1 si estás en Fauna | **2**: Luz (1) → el sitio en la lista ordenada por cercanía o en el mapa (2). Si no está cerca: escribir su nombre en «Ir a un sitio» y Enter (2) |
| R3 | Dónde y cuándo veo la Vía Láctea desde un punto | **4**: Luz → Noche → Vía Láctea → punto | 4 (desde Fauna, conmutador incluido) | **2**: Noche (1) → «Usar mi ubicación» o un toque en el mapa (2). Con la ubicación guardada, **1**: Noche ya contesta para tu ubicación |
| R4 | La luna o la Vía Láctea sobre un objeto | 3 + el formulario (Luz → Noche → Sobre un objeto) | 4 desde Fauna | **2**: Noche (1) → pestaña «Sobre un objeto» (2). Desde la respuesta de la Vía Láctea, 1: «Sobre un objeto desde aquí» con el punto puesto |
| R5 | Fauna este finde cerca | 3: Fauna → Este finde → Cerca de mí + permiso (o portada → Este finde: 1, pero sin cercanía) | 3 | **1**: portada → «Este finde» con tu ubicación guardada (tarjeta de fauna cerca de ti) o **2**: Fauna (1) → «Este finde» (2), ya ordenado por cercanía |
| R6 | Volver atrás o cambiar de modo | conmutador: 1, pero cae en la entrada del modo; sin migas en Vía Láctea, alinear, Qué veo aquí | volver a una sección del otro modo: 2-3 | **1**: barra común (móvil) o menú (escritorio) con Luz, Noche y Fauna siempre; migas en todo lo que no es entrada de sección; el botón atrás del navegador devuelve al mismo estado (todo en la URL) |

Además (comprobación del resto de entradas a ≤ 2): calendario de luz o de fauna, lo habitual, «Por especie» (la
carta), hides, rarezas, normas, avisos, método, plan y fuentes quedan a 2 (menú → pestaña, o Más → enlace).

## Navegación

### Decisión de fondo (decisión 0036)
Hoy la navegación depende del modo: el menú de Luz solo existe en `/luz/**`, el de Fauna en `/fauna/**` y la portada
no tiene. Es la causa de casi todos los toques de más. **Pasa a ser una sola, igual en todas las páginas**, con las
tres entradas que Pablo usa (Luz, Noche, Fauna) siempre a la vista; los modos siguen existiendo (0015: dos
catálogos, color de sección `data-seccion`, `/luz/**` y `/fauna/**`), pero el conmutador deja de ser un control
aparte: el propio menú lo es. La segunda capa (calendario, lo habitual, por especie…) son **pestañas** dentro de cada
entrada, en el path y sin JS. Modifica la 0033 (cuatro secciones por modo); Noche sigue siendo sección de Luz y no
modo (0032).

| Entrada | Ruta | Pestañas (segunda capa, `nav.pestanas`) | Marca activa en |
|---|---|---|---|
| **Inicio** (solo móvil; en escritorio, el logo) | `/` | — | `/`, `/buscar`, `/plan` |
| **Luz** | `/luz` (proxy de la 0029, sin cambios) | Hoy (`/luz`) · Calendario (`/luz/calendario`) · Lo habitual (`/luz/habitual`) | `/luz/dia/*` salvo `astro`, `/luz/spot/*`, `/luz/calendario*`, `/luz/evento/*`, `/luz/habitual*` |
| **Noche** | `/luz/via-lactea` | Vía Láctea (`/luz/via-lactea`) · Esta noche (`/luz/noche`) · Sobre un objeto (`/luz/alinear`) | esas tres y `/luz/dia/*/astro` |
| **Fauna** | `/fauna` | Dónde ir (`/fauna`) · Por especie (`/fauna/carta`) · Calendario (`/fauna/calendario`) | `/fauna/**` salvo lo de Más |
| **Más** | `/mas` (nueva, común) | — | `/mas`, `/luz/alertas`, `/luz/metodo`, `/fauna/hides`, `/fauna/rarezas`, `/fauna/normas`, `/fauna/aqui`, `/fuentes` |

- «Noche» abre en la Vía Láctea porque es la pregunta de la noche (R3); «Esta noche» (los tres mejores spots y la
  luna) queda a una pestaña y sigue accesible desde el momento «Noche» de Luz Hoy (0029).
- «Mapa» de Fauna pasa a llamarse **«Por especie»**: con un solo mapa en toda la web (031b), «Mapa» ya no distingue
  nada; lo que distingue a la carta es que se elige una especie.
- `/mas` sustituye a `/luz/mas` y `/fauna/mas` (redirección 308 a `/mas#luz` y `/mas#fauna`). Tres grupos: **Luz**
  (Avisos en tu calendario, Plan de varios días, Cómo se puntúa), **Fauna** (Hides, Rarezas de la semana, Normas, Qué
  veo aquí un día), **General** (Tu zona, Fuentes y licencias, Guardar para sin conexión, Tema).
- `/fauna/aqui` se titula **«Qué veo aquí un día»** (no «Cerca de mí»): solo hay un «Cerca de mí» en la web.

### Escritorio (≥ 1000 px): cabecera de 56 px, una línea
```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ ◒ Rasante      Luz   Noche   Fauna   Más ▾                 [⌖ Cerca de mí]  [Ir a un sitio…]  ☾ │
│                ‾‾‾                                                                            │
└──────────────────────────────────────────────────────────────────────────────────────────┘
  Luz › Calendario › Boira del valle del Ebro                     ← migas (solo bajo la entrada)
  Hoy · Calendario · Lo habitual                                  ← pestañas de la entrada activa
```
- Enlaces del menú: 1 rem, peso 500, `white-space: nowrap`, `line-height: 1.25`, hueco 24 px, activo con raya
  inferior de 2 px en el color de la sección y `aria-current="page"`. «Más ▾» es un `<details>` (sin JS) con la
  misma lista que `/mas`.
- «⌖ Cerca de mí» es un botón con borde (44 px de alto); con ubicación guardada dice «⌖ Cerca de ti» y su menú
  (`<details>`) tiene «Actualizar» y «Olvidar ubicación». Ver «Cerca de mí».
- «Ir a un sitio…»: `<form method="get" action="/sitios">` con un `<input type="search" name="q">` de 16 ch. Busca
  por nombre en spots y lugares de fauna (ver 031a). Entre 1000 y 1279 px se queda en un icono de lupa que abre el
  campo (`<details>`), para que la línea no se apriete.

### Móvil (< 1000 px): cabecera fina y barra inferior común
```
┌──────────────────────────────────┐
│ ◒ Rasante        [⌖ Cerca de mí] ☾ │   56 px; sin conmutador
├──────────────────────────────────┤
│ Noche › Vía Láctea                 │   migas (si no es entrada)
│ [Vía Láctea] [Esta noche] [Objeto] │   pestañas, desplazables, 44 px
│ …                                  │
├──────────────────────────────────┤
│  ⌂      ☀      ☾      ◉      ⋯     │   barra común, 64 px + safe-area
│ Inicio  Luz   Noche  Fauna   Más   │   13 px, 700 la activa, raya de 3 px
└──────────────────────────────────┘
```
- Cinco accesos en **todas** las páginas, portada incluida (hoy la portada, `/buscar`, `/plan` y `/fuentes` no
  tienen barra). Texto a 0,8125 rem (13 px) con `line-height: 1.2` y `white-space: nowrap` (hoy 11,52 px).
- «Ir a un sitio» en el móvil: primera línea de `/luz` y `/fauna` (encima de la lista) y en `/mas`.

### Migas y «volver»
- `ui/Migas.tsx` (nuevo): `<nav aria-label="Estás en">` con la entrada y la pestaña como enlaces y la página actual
  sin enlace. Sale en toda página que no sea la entrada de una pestaña: fichas de spot, lugar, especie y evento,
  alinear, método, avisos, hides, rarezas, normas, qué veo aquí, `/sitios`. Sustituye al rótulo suelto de las fichas
  («Fauna · Destacado») y al de la Vía Láctea («Núcleo de la Vía Láctea · los próximos doce meses»).
- La ficha de spot no sabe de dónde vienes (sin estado en la URL, como decidió la 030): sus migas son «Luz › Hoy ›
  <spot>»; las de un sitio de noche, «Noche › Esta noche › <sitio>».
- No hay botón «volver» propio: el atrás del navegador vuelve al mismo estado porque todo va en la URL; las migas
  hacen de «subir».

### Portada: respuesta y accesos directos
```
Escritorio (≥ 1000 px): dos columnas, 620 px + 320 px, centradas en 1 000 px como mucho
┌─────────────────────────────────────────────┬───────────────────────────┐
│ ¿Cuándo tienes tiempo?                       │ Ir directo                 │
│ [Hoy] [Este finde] [Otra fecha] [Varios días]│ ☀ Atardecer y amanecer  →  │
│ ⌖ Cerca de ti · ordenado por cercanía  Cambiar│ ☾ La Vía Láctea desde un   │
│ Luz · hoy        (TarjetaPlan)               │   punto                 →  │
│ Fauna · hoy      (tarjeta)                   │ ◎ Sobre un objeto       →  │
│ Esta noche · Luna al 7 % → Vía Láctea        │ ◉ Fauna cerca           →  │
│ En temporada (3)                             │ ▦ Calendario de luz     →  │
│                                              │ ▦ Berrea, grullas…      →  │
└─────────────────────────────────────────────┴───────────────────────────┘
Móvil: lo mismo en una columna; «Ir directo» como rejilla de 2 × 3 justo después de las dos tarjetas.
```
- La línea de zona va **arriba**, bajo el «¿Cuándo?»: «⌖ Cerca de mí» como botón (sin ubicación) o «Cerca de ti ·
  ordenado por cercanía · Cambiar» (con ella); sin JS, «En toda España · Elige tu zona» (enlace a `/zona`). Sustituye
  a «Elige tu zona» del final, que sale.
- «Ir directo» son seis `TarjetaSeccion` compactas (icono 22 px, título, flecha; 56 px de alto): `/luz`,
  `/luz/via-lactea`, `/luz/alinear`, `/fauna`, `/luz/calendario`, `/fauna/calendario`.

## «Cerca de mí»

### Qué hace
Un solo botón, el mismo componente (`ui/CercaDeMi.tsx`, sustituye a `features/consulta/CercaDeMi.tsx` y a los botones
de `FiltroZona` y `FiltroFauna`), en la cabecera de todas las páginas y en la línea de zona de la portada, `/luz` y
`/fauna`:
1. Pide la ubicación (`pedirUbicacion()` de `lib/ubicacion.ts`, ya hace el reintento aproximado).
2. La guarda **solo en el navegador**: `localStorage` (`ubicacion`, 3 decimales, como hoy) para las distancias de
   las páginas estáticas de Luz, y la cookie `rasante_cerca=lat,lon` **redondeada a 1 decimal (~11 km)**, 60 días,
   `SameSite=Lax`, para que las páginas dinámicas (portada, `/fauna`, `/luz/via-lactea`) contesten sin JS después y
   sin parpadeo. El servidor la lee en cada petición y no la guarda ni la registra (decisión 0036).
3. Aplica la cercanía donde estás: portada → plan y fauna de cerca (`/?cerca`, recarga); `/luz/dia/*` → filtro a
   100 km y **orden por cercanía**; `/fauna` → `?cerca=lat,lon` (1 decimal; hoy 2); `/luz/via-lactea` →
   `?punto=` con tu ubicación (aquí sí 3 decimales, en la URL de esa consulta, como ya hace «Dónde estoy»); en
   cualquier otra página → la portada.

### Dejar claro que ordena por cercanía
Encima de cada lista afectada, la línea de zona dice qué pasa, en `aria-live="polite"`:
- Luz: «⌖ Cerca de ti · a menos de 100 km · ordenado por cercanía» y dos pastillas «Por cercanía | Por nota» (la
  activa con `aria-pressed`), y «25 · 50 · 100 km». Cada fila lleva la distancia («a 34 km») en su meta.
- Fauna: «⌖ Cerca de ti · lugares a menos de 100 km, del más cercano al más lejano».
- Portada: «⌖ Cerca de ti · lo mejor a menos de 100 km».
- Sin ubicación: «En toda España · ⌖ Cerca de mí» (botón) o «En Asturias · Cambiar».

### Si se deniega o no hay JS
- **Denegada o sin señal**: el estado en una línea (`role="status"`, los textos de `pedirUbicacion`) y, debajo, el
  formulario de zona ya abierto: **provincia** (las 52 capitales, `lib/provincias.ts`, lista fija con su lat/lon) o
  **comunidad** (lo de hoy). Elegir provincia equivale a ponerse en su capital (misma cookie `rasante_cerca`);
  comunidad, la cookie `rasante_ccaa` de siempre.
- **Sin JS**: el botón de la cabecera es un enlace a `/zona?volver=<ruta>`, página estática con ese formulario GET;
  `src/app/zona/route.ts` (manejador sin estado) pone la cookie por `Set-Cookie` y redirige (303) a `volver` (solo
  rutas internas: empieza por `/` y no por `//`). En Luz sin JS, la zona lleva a `/buscar?que=luz&lat=…&lon=…`
  (ya soportado) porque `/luz/dia/*` es estática.
- **Olvidar**: borra `localStorage` y las dos cookies; en `/mas` («Tu zona») y en el menú del botón.

### Ética y privacidad
- Ninguna ubicación del usuario sale a terceros (no hay geocodificación ni analítica). Las teselas del mapa sí se
  piden a OpenStreetMap con el encuadre, como hoy.
- La cercanía solo ordena **lugares y spots** del catálogo; nunca acerca ni amplía avistamientos de especies
  sensibles (0011): la carta y las fichas mantienen sus zonas y resoluciones actuales.

## La Vía Láctea respondiendo a la pregunta (`/luz/via-lactea`)

### Entrada
- **Punto**: mapa común (un toque pone el punto), «⌖ Usar mi ubicación», coordenadas en texto (`leerPunto`, como hoy)
  y los dos ejemplos. Con la cookie `rasante_cerca` y sin `punto`, contesta para tu ubicación y lo dice («Desde tu
  ubicación aproximada · Cambiar»).
- **Fecha**: `noche=AAAA-MM-DD` opcional. Sin ella, **la próxima noche buena** desde hoy (la primera con `clase`
  «buena» según `noche()`; si no hay en 30 días, la primera «corta»; si no, la primera de los doce meses con núcleo).
  Un `<input type="date" name="noche">` con «Ver esa noche» y «‹ noche anterior · noche siguiente ›».

### Salida, en este orden
```
┌──────────────────────────────────────────────────────────────┐
│ Noche › Vía Láctea                                            │
│ La Vía Láctea desde 40,42 N · 3,70 O                 Cambiar │
│                                                               │
│ El núcleo se ve el sábado 6 de marzo de 4:10 a 6:00,         │  ← frase (h2 grande)
│ mirando al sureste (140°) a 12° de altura; lo mejor, a las   │
│ 5:20.                                                         │
│                                                               │
│   E        SE         S         SO        O                   │  ← dibujo (SVG, sin JS)
│   ·          ● 5:20                                            │
│          ○ 4:10   ○ 6:00                                       │
│  ─────────────────────────────────────── horizonte (o relieve)│
│  Luna: no molesta (3 %).  Noche cerrada de 19:40 a 5:55.      │
│                                                               │
│ ▂▁▁▁ Desde aquí se ve mal: cielo de ciudad (Bortle 9).        │  ← veredicto del cielo, aparte
│ Cielo oscuro más cerca: Cascada del Chorro, a 126 km → ver allí│
│                                                               │
│ Otras noches buenas                                           │
│ Dom 7 mar   4:05–6:00   SE 140°   12°   →                     │
│ Lun 8 mar   4:00–5:55   SE 140°   12°   →                     │
│ … (8 filas; «Ver más» suma 8)                                 │
│                                                               │
│ [Sobre un objeto desde aquí →]                                │
│ ▸ Calendario de los próximos doce meses                       │  ← <details>, cerrado
└──────────────────────────────────────────────────────────────┘
```
- **La frase** sale de una función pura nueva, `respuestaVia(lat, lon, fecha, tz, hz)` en
  `features/vialactea/respuesta.ts`, que reutiliza `noche()` y `detalle()` (`features/vialactea/noches.ts`) y
  `posicionNucleo()` y `ALTURA_MINIMA_NUCLEO = 10` (`features/alinear/via.ts`, el mismo 10° que el pipeline):
  - ventana = el **primer tramo útil** de `noche().tramos` (sol ≤ −18°, núcleo ≥ 10° o sobre el relieve, luna que no
    molesta); si hay dos tramos (la luna sale a mitad), el más largo, y la frase lo dice;
  - «lo mejor» = el instante de máxima altura del núcleo **dentro de la ventana** (paso de 5 min), con su azimut y
    altura; la dirección en palabras con ocho rumbos (norte, noreste, este, sureste, sur, suroeste, oeste, noroeste)
    y el azimut entre paréntesis; horas a 10 min (`hora10`) en la hora local del punto (`zonaHoraria(lon)`:
    Canarias, una menos); día con nombre («el sábado 6 de marzo»).
  - Las cifras del ejemplo son ilustrativas; las reales las da el cálculo.
- **El dibujo** (`features/vialactea/Dibujo.tsx`, SVG del servidor, 320 × 140, `role="img"` con la frase como
  `aria-label`): el horizonte del este al oeste pasando por el sur (90° a 270°; si la ventana cae fuera, se desplaza
  para centrarla), la línea del relieve si el spot lo tiene, y **tres puntos**: el núcleo al empezar, en lo mejor
  (relleno) y al acabar, cada uno con su hora; marcas de rumbo cada 45°. Nada más: ni la banda ni encuadres (0031).
- **El cielo va aparte**: el veredicto de hoy (`Escala` + «Se ve mal», motivos y «cielo oscuro más cerca») sale
  **debajo** de la frase y no cambia la respuesta astronómica. Las noches buenas se eligen por `clase` (luna,
  noche cerrada y altura), no por `colorDe()`; el color del sitio solo tiñe la escala del veredicto. Así Madrid ya
  contesta «el sábado 6 de marzo…» y avisa de que su cielo es malo, con enlace al oscuro más cerca (`?punto=` del
  spot). Cambia la 029b en esto; la 0031 sigue igual (el cielo manda en **cómo** se ve, no en **cuándo**).
- **Otras noches buenas**: las 8 siguientes de clase «buena» desde la noche mostrada (y «corta» si no hay), una fila
  cada una: día, ventana, rumbo y altura de «lo mejor», enlace a `?noche=`. «Ver más» (enlace con `&mas=16`, sin JS).
- **Calendario**: el `CalendarioNoches` de hoy, en un `<details>` cerrado con los doce meses; marca la noche mostrada.
- **Sobre un objeto desde aquí**: `/luz/alinear?astro=via&punto=<lat>, <lon>` (ya lo lee), botón secundario.
- La página de detalle de una noche que hay hoy (`?noche=` con `Detalle`) se funde con esto: la frase y el dibujo
  sustituyen a «aparece / máximo / deja de servir»; la línea de la luna y las nubes del mes quedan debajo.

### Casos límite
- **Sin punto**: título «¿Desde dónde?», «⌖ Usar mi ubicación», mapa, coordenadas y ejemplos; nada más.
- **Fuera de España** (`enEspana`): el aviso de la 029, sin respuesta. No hay caso de hemisferio sur; aun así la
  dirección sale del azimut calculado, nunca se supone «al sur».
- **Meses sin núcleo de noche** (noviembre a febrero en la península): sin `noche`, salta a la próxima noche buena
  aunque sea en marzo, y lo dice antes: «De noviembre a febrero el núcleo no sale de noche aquí. La próxima noche
  buena es…». Con `noche` pedida sin núcleo: «El 20 de diciembre el núcleo no se ve de noche desde aquí: está bajo
  el horizonte durante la noche cerrada.» y la próxima buena.
- **Luna**: si la noche pedida tiene la luna encima toda la noche cerrada: «Esa noche la luna (92 %) lo tapa: la
  próxima noche buena es…». Si la deja libre una parte, la ventana es esa parte y la frase añade «después de que se
  ponga la luna (3:05)».
- **Noche corta** (clase «corta»: < 120 min o < 15° de altura): la frase dice «solo un rato» y la escala de la
  ventana va un peldaño abajo.
- **Ninguna noche en doce meses** (no debería pasar en España; sí con relieve muy alto): «En los próximos doce meses
  el núcleo no supera los 10° (o el relieve) de noche desde aquí».
- **Cambio de hora**: las horas salen de `toLocaleTimeString` con la zona del punto, así que la noche del cambio es
  correcta; la prueba lo cubre.
- **Sin JS**: todo se calcula en el servidor; el mapa no sale y quedan coordenadas, ejemplos, «tu ubicación» (si hay
  cookie) y `/zona`.

## Un solo mapa en toda la web

### Inventario de hoy
| Mapa | Dónde | Base | Teselas | Controles | Marcadores |
|---|---|---|---|---|---|
| `MapaSpots` | `/luz/dia/*`, `/luz/habitual/*`, `/buscar`, `/plan` | `useMapaBase` | OSM | zoom, «Nubes ahora», leyenda | círculos numerados (030d) y huecos |
| `MapaFicha` (vía `MapaSpot`) | ficha de spot | `useMapaBase` | OSM | zoom, nubes, leyenda de trazos | punto + trazos (`trazos.ts`) |
| `MapaEventos` | ficha de evento de luz y de fauna, ficha de lugar de fauna, hides, mes del calendario | `useMapaBase` | OSM | zoom, nubes | círculo del evento, puntos de spots/lugares, salida de ruta |
| `PuntoSelector` | `/luz/via-lactea` | `useMapaBase` | OSM | zoom, nubes | un `circleMarker` propio |
| `CartaEspana` | `/fauna/carta` | `useMapaBase(…, "ign")` | **OSM + MTN del IGN encima** | zoom, nubes, capas propias, **hoja arrastrable** | celdas magenta, rayado, rayos de sol, `lugar-ebird`/`lugar-espacio` propios |
| — | `/fauna` (Dónde ir) | — | — | — | **sin mapa** (la 030 lo pedía y no se hizo) |

### Después
- **Un componente**, `ui/mapa/Mapa.tsx`, sobre `useMapaBase` (que pierde `Fondo`, `IGN_MTN` y el parámetro `fondo`):
  OSM siempre, mismos controles (zoom arriba a la izquierda, «Nubes ahora», leyenda dibujada abajo), misma carga
  perezosa, mismo bloque `.mapa-sin-js`, mismo plegado en móvil, mismas opciones (`scrollWheelZoom` solo cuando el
  mapa es la columna fija de una lista).
- **Marcadores comunes** en `ui/mapa/marcadores.ts` (extraídos de `MapaSpots`): numerado (26 px, `--nivel-<n>`),
  hueco (sin nota), punto (12 px, borde `--texto`), elegido (anillo 3 px `--foco`). Los usan los cinco mapas.
- **La carta** (`/fauna/carta`, «Por especie») usa la maqueta de `/luz/dia/*`: en escritorio, panel a la izquierda
  (620 px: especie, mes, día, ficha de cuadrícula, «las más altas») y el mapa fijo a la derecha; en el móvil, panel
  y debajo el mapa abierto (es el contenido). La cuadrícula de fauna es **una capa encima** del mapa común («Fauna de
  la especie», magenta con los mismos tramos y rayado), apagable en la leyenda, como el sol del día. Los lugares con
  nombre, con el marcador «punto».
- **`/fauna` gana su mapa** a la derecha (escritorio) o plegado tras la lista (móvil), con los lugares numerados como
  la lista, igual que Luz Hoy (`data-lugar` en fila y marcador).
- **Se borra**: `Fondo`, `IGN_MTN` y `.capa-ign`; la maqueta a pantalla completa de la carta (`.carta`,
  `.carta-mapa`, `.carta-panel`, `.carta-asa`, `data-hoja`, `alturaHoja`, el estado `hojaAlta`) y lo que quede de
  `13-carta.css` que no use el panel; los estilos `lugar-ebird`/`lugar-espacio`; el `circleMarker` propio de
  `PuntoSelector`; la línea del MTN del IGN en `/fuentes` si solo era el fondo (el IGN sigue si se usa en otra
  cosa, p. ej. el relieve). Se mantienen `/fauna/mapa` (redirige) y `/fauna/lugares-mapa` (datos).

## Escritorio sin texto apelotonado (031d)

### La fila del ranking (031d1, prioridad alta)
Es lo primero que se ve en `/luz` y lo que Pablo señaló; va en su propio PR, antes que el resto de 031d y sin esperar
a 031a-c (no depende de ellos; si 031a ya ha tocado `Ranking.tsx` por el orden por cercanía, se rebasa y se respeta).

1. **Columna de la cifra con ancho para la palabra más larga.** Se elige ancho fijo, no apilar: apilar la palabra
   bajo las barras haría la fila de tres líneas y más alta que la miniatura (56 px). La fila pasa a
   `grid-template-columns: 2ch var(--ancho-cifra-fila) minmax(0, 1fr) 56px` con `--ancho-cifra-fila: 6rem` (96 px,
   token nuevo en `01-tokens.css`). Cabe la palabra más larga de las cuatro escalas en la fila: «Excelente» a
   0,8125 rem / 650 (≈ 68 px) + las cuatro barras pequeñas y su hueco (≈ 20 px) = ≈ 88 px; y «días buenos» de lo
   habitual (≈ 70 px). La cifra queda en dos líneas (número; barras + palabra), con `.cifra-fila .escala`
   `white-space: nowrap` y la palabra a `--t-rotulo` (0,8125 rem). Es el arreglo de la fila 2 de la tabla
   (`.cifra-fila` desbordando 64 px). En móvil (412 px) queda para el nombre ≈ 170 px: suficiente con el nombre en
   hasta dos líneas.
2. **El motivo se ajusta al ancho, 2 líneas como mucho.** `.fila .por-que`: fuera `white-space: nowrap`; `display:
   -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; overflow: hidden;
   overflow-wrap: break-word`, 0,875 rem / 1,45, `max-width: 60ch`. Nada en la fila es más ancho que su contenedor:
   `.fila-txt { min-width: 0 }` (ya está), la columna del texto `minmax(0, 1fr)` (antes `1fr`, que deja crecer la
   columna con una palabra larga), `.fila .meta { min-width: 0 }` y `.fila h3 { overflow-wrap: break-word }`.
3. **El motivo de la fila es una frase llana; el detalle, en la ficha.** La fila dice «Pocas nubes altas para dar
   color», no «Lienzo escaso de nubes altas/medias (29 % sobre ti y hacia el sol)». Los porcentajes siguen en
   «Por qué esta nota» de la ficha (`PorQue.tsx`), sin cambios. La frase sale de una tabla fija, sin IA:
   - `src/features/spots/frase.ts` (nuevo) exporta `fraseFila(n: NotaMomento): string`: toma el mismo factor que
     hoy (`motivos(n, 1)[0]`, el de más peso) y busca su frase en `FRASES`, una lista ordenada de reglas
     `{ nombre, empieza?, estado, frase }` (la primera que encaja gana). `empieza` (prefijo de `texto`) solo hace
     falta donde un mismo nombre y estado tienen causas opuestas (el lienzo: escaso o muy cubierto).
   - Sin `estado` en el factor: `puntos ≥ 0,5` → bien, `≤ −0,5` → mal, si no regular. Sin `nombre` (informes
     anteriores a 027c, niebla, luna): el `texto` hasta el primer « (» o «:», sin cifras; si queda vacío, ninguna
     frase (la fila no pinta `.por-que`).
   - Determinista: misma nota → misma frase; ninguna lleva cifras ni «%»; todas ≤ 45 caracteres.
   - Las reglas (todas en `FRASES`; el implementador puede pulir el texto sin pasar de 45 caracteres):

     | Factor (`nombre`) | bien | regular | mal |
     |---|---|---|---|
     | Lienzo de nubes, «Buen lienzo…» | Nubes altas para dar color | Nubes altas para dar color | — |
     | Lienzo de nubes, «Lienzo escaso…» | — | Pocas nubes altas para dar color | Casi sin nubes que se tiñan |
     | Lienzo de nubes, «Cielo muy cubierto…» | — | Demasiadas nubes arriba | Cielo tapado por arriba |
     | Lienzo de nubes, «Cielo casi sin nubes…» | Cielo limpio, sin nubes que se tiñan | (la misma) | (la misma) |
     | Camino del sol | El sol llega sin nubes delante | Algunas nubes tapan el sol al final | Nubes en el horizonte tapan el sol |
     | Nubes bajas | Sin nubes bajas encima | Algunas nubes bajas tapan el cielo | Nubes bajas tapan el cielo |
     | Aire | Aire limpio, colores vivos | Algo de calima o humedad | Calima: colores apagados |
     | Lluvia | Sin lluvia prevista | Puede llover | Lluvia probable |
     | Visibilidad | Buena visibilidad | Algo de bruma | Niebla o bruma en el sitio |
     | Relieve | Horizonte despejado hacia el sol | Una montaña quita algo de luz | Una montaña tapa el sol |
     | Nubes en la ventana | Noche despejada | Algunas nubes de noche | Noche nublada |
     | Luz de la luna en esa ventana · Luna | Sin luna | Algo de luna | La luna aclara el cielo |
     | Transparencia | Aire transparente | Algo de bruma o humedad | Aire turbio |
     | Contaminación lumínica | Cielo oscuro | Algo de contaminación lumínica | Mucha contaminación lumínica |
     | Cúpula de luz | Sin ciudades que alumbren | Una ciudad alumbra el horizonte | Una ciudad grande alumbra el cielo |
     | Rachas | Poco viento | Rachas de viento | Viento fuerte |
     | Vía Láctea | Horas de Vía Láctea sin luna | Poco rato de Vía Láctea sin luna | Casi sin Vía Láctea sin luna |

     Un «—» es una combinación que el modelo de `rasante/notas/luz.py` no da; si llegara, vale la frase regular de
     esa misma regla. Un `nombre` que no está en la tabla cae en la regla de «sin `nombre`».

   - La fila (`FilaRanking` en `tipos.ts`) gana `frase: string`; `ranking.ts` la rellena con `fraseFila(n.nota)`;
     lo habitual (`habitual.ts`) pone `motivoClima(…)`, que ya es llano. `Ranking.tsx`, `/luz/noche`, `/buscar` y
     `/plan` pintan `f.frase` en `.por-que` y quitan el `title` con los motivos técnicos. Las rutas
     `datos-ranking` y `datos-habitual` mandan `frase` en vez de `motivos`.
4. **Números con la misma letra.** `.fila .pos` y `.fila .meta` dejan `--f-datos` (monoespaciada) y pasan a
   `--f-cuerpo` con `font-variant-numeric: tabular-nums` (las horas y los km se alinean sin cambiar de familia); fuera
   el `.fila .meta .prov` que ya no hace falta. Lo mismo en `/buscar` y `/plan` (`small` de la fila) y en
   `.lista-cerca-catalogo` de «Luz cerca» si usan `--f-datos` para horas o km. La cifra (`.cifra-num`) ya es la sans
   con `tabular-nums`.
5. **Mismo resultado en todas partes.** Modo claro, oscuro y rojo; escritorio y móvil; y las listas que reutilizan la
   fila o su cifra: `/luz` (ranking y «Cerca de mí»), `/luz/habitual/*`, `/buscar`, `/plan`, `/luz/noche`, «Luz cerca»
   en las fichas de lugar (`LuzCerca.tsx`) y `/fauna` (`.fila-lugar`, que no tiene motivo pero sí cifra y nombre).

Criterios de 031d1 (prioridad alta):
- [x] **E2E de solapes en la fila** en `e2e/escritorio.spec.ts` (lo crea 031d1 con este caso; 031d2 añade el
      medidor): en 1366 × 900 y 1440 × 900, en `/luz` (y en `/luz/habitual/<mes>/atardecer`, `/buscar?q=cala`,
      `/plan`, `/luz/noche` y `/fauna`), para cada fila visible: el rectángulo de `.cifra-fila` (y de su
      `.escala-palabra`) no corta el de `h3` (`getBoundingClientRect`, tolerancia 1 px: `cifra.right ≤ h3.left + 1`
      o sin intersección vertical); ningún hijo de texto de la fila (`h3`, `.meta > span`, `.por-que`,
      `.escala-palabra`) tiene `right > fila.right + 1`; `.fila.scrollWidth ≤ .fila.clientWidth + 1`; `.por-que`
      ocupa como mucho 2 líneas (`height ≤ 2 × line-height + 1`). Se repite en Pixel 7 y en los dos temas, con
      `colorScheme: "light"` y `"dark"` como en `tema.spec.ts`.
- [x] En las mismas filas, `getComputedStyle` de `.meta > span` tiene la misma `font-family` que `h3` y
      `font-variant-numeric` contiene `tabular-nums`.
- [x] Prueba pura `e2e/frase-fila.spec.ts`: el factor de lienzo con `texto` «Lienzo escaso de nubes altas/medias
      (29 % sobre ti y hacia el sol)» y estado regular da «Pocas nubes altas para dar color»; cada regla de `FRASES`
      tiene ≤ 45 caracteres y ningún dígito ni «%»; llamar dos veces da lo mismo; un factor sin `nombre` («Niebla
      probable: 80 %») da «Niebla probable»; uno sin `nombre` ni texto útil, `""`.
- [x] Ninguna fila del ranking de `/luz` pinta un `.por-que` con cifras (e2e: `/\d|%/` no aparece en
      `.fila .por-que`). Queda fuera `/luz/habitual/*`, cuyo motivo (`motivoClima`) ya es una frase llana con su
      porcentaje.
- [x] Capturas «después» de `/luz` a 1366 y 1440 en oscuro y claro, y en Pixel 7, en `docs/diseno/031/despues/`.

### Los diez peores, con su arreglo
Ancho de las capturas: 1366, 1440 y 1920 (los móviles se arreglan con lo mismo). Valores concretos; los tokens nuevos
o cambiados van a `01-tokens.css` y a `sistema.md` en el PR.

| # | Problema (selector · páginas · valor medido) | Arreglo |
|---|---|---|
| 1 | Interlineado de menús: `nav.menu > a`, `details.menu-mas > summary`, `.menu-mas-lista > a` (27 páginas, `normal` = 1,20, en 3 «líneas») y `nav.barra-inferior > a` (11,52 px) | Menú 1 rem / 1,25, `white-space: nowrap`; lista de «Más» en bloque, 10 px 16 px de relleno, 1,35; barra inferior 0,8125 rem / 1,2, `nowrap` |
| 2 | `.cifra-fila` desborda su columna de 64 px (69-91 px; 5 páginas): «Regular» se monta sobre el nombre | Lo arregla 031d1 (abajo, «La fila del ranking»): columna fija de 6 rem |
| 3 | `.por-que` cortado con puntos suspensivos (`nowrap` + `overflow: hidden`, 406 > 205 px en móvil; también en escritorio) | Lo arregla 031d1: frase corta, como mucho 2 líneas con «…» (`line-clamp`) |
| 4 | Solapes de hermanos en línea: `li > a` con `li > small` (204 × 15 px), `td > a` con `td > small` (294 × 13), `p.inicio-noche > span.rotulo` con `a`, `li > strong` en método, `p.mejor-momento > span.hora` con `span.relieve`, `li.* > span` con `span.pts` | Cada pareja en `display: flex; flex-wrap: wrap; column-gap: var(--e-2); row-gap: 2px; align-items: baseline`; el `small` de las listas en su propia línea (`display: block`); los puntos (`.pts`) en una columna `auto` de una rejilla `1fr auto` |
| 5 | `h1` con interlineado 0,98-1,05 (`header.titular > h1`, `.ficha-cab h1`: 33,6/32) en 2-3 líneas | `line-height: 1.15`, `text-wrap: balance`; `h2` 1,25; `h3` 1,3 |
| 6 | Botones en dos líneas con `normal` (`.filtro-zona-cerca .boton`, `.consulta-acciones .boton`, `.enlaces-lugar .boton`, `li > a.boton`, `p > a.boton`, `.filtro-fauna .boton`) | `.boton { line-height: 1.25; min-height: 44px; white-space: nowrap }` y sus contenedores `display: flex; flex-wrap: wrap; gap: var(--e-2)` |
| 7 | Columnas de texto > 80 caracteres: `section.seccion > p` (~83 car/línea en 1 088 px) y `p.nota-pie` (~121 car/línea a 11,52 px) | `--medida: 68ch` como `max-width` de `p`, `li` y `.nota-pie` dentro de `main`; `.nota-pie` a 0,875 rem (nada por debajo de 0,8125 rem, que pasa a ser también `--t-rotulo`); `th` de 11,2 px a 0,8125 rem |
| 8 | Huecos de 0 px entre tarjetas: `main.calendario > section.seccion` (meses y provincias), `div.ficha-grid > section.seccion`; 6 px en `span.mini-notas > span` | Pilas de secciones en `display: grid; gap: var(--e-5)` (24 px); tarjetas hermanas con `gap` ≥ `var(--e-3)` (12 px); `.mini-notas` `gap: var(--e-2)` |
| 9 | Desbordes de formularios: `form.consulta > label` (185 > 162 px en Vía Láctea y alinear), `details.filtro-zona > .filtro-zona-cuerpo` (244 > 121 px en `/fauna`) | `form.consulta { grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr)) }`, etiquetas `min-width: 0`; el cuerpo del filtro `width: max-content; max-width: 100%` con `flex-wrap` |
| 10 | `overflow-wrap: anywhere` (123 casos: `figcaption`, `li > a`, `07-ficha.css`, `08-pie-y-textos.css`) que parte palabras sin necesidad, y falsos positivos que esconden lo real (`h2#donde-ir` y `legend` del Tema son `.sr` u ocultos) | `overflow-wrap: break-word` (solo parte lo que no cabe) y `hyphens: auto` con `lang="es"`; el medidor descarta `.sr`, sus descendientes y lo que no se pinta (`checkVisibility()`) |

Escala tipográfica después: cuerpo 1 rem / 1,5 · pequeño 0,875 rem / 1,45 · rótulo 0,8125 rem / 1,3 · `h1`
`--t-titulo` / 1,15 · `h2` 1,25 rem / 1,25 · `h3` 1,05 rem / 1,3 · controles 1,25. Columna de lectura `--medida: 68ch`;
columna de lista 620 px y página 1 240 px como hoy; en 1920 px nada crece más allá de 1 240 px.

### La prueba que lo vigila
`e2e/escritorio.spec.ts` con `e2e/util/medidor.ts` (el mismo criterio de «Cómo se midió» de `mediciones.md`, puesto en
código):
- Páginas: las 31 de `mediciones.md` (con la ruta de cada una); anchos 1366 × 900, 1440 × 900 y 1920 × 1080, y Pixel 7
  como cuarto proyecto. Con JS (las páginas sin JS ya tienen su prueba).
- Falla si: la página tiene scroll horizontal; un elemento con texto propio tiene `scrollWidth > clientWidth + 1` con
  `overflow` distinto de `auto`/`scroll`; un elemento con texto en 2 o más líneas tiene `line-height < 1,25 ×
  font-size` (`normal` cuenta 1,2); dos hermanos con texto se cruzan más de 2 px **comparando sus cajas de línea**
  (`getClientRects()`, no la caja entera, para no confundir un enlace partido en dos líneas); texto visible por debajo
  de 13 px; un párrafo de 80 caracteres o más con más de 80 caracteres por línea; dos tarjetas hermanas a menos de
  8 px.
- Descarta `.sr` y descendientes, lo no visible (`checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })`),
  `.leaflet-container` y `<details>` cerrados.
- Las excepciones, si alguna queda, en `e2e/util/medidor-excepciones.ts` con su motivo; al cerrar 031d2, vacío.
- El caso de la fila del ranking (031d1) va aparte en el mismo fichero y no admite excepciones.
- El informe de un fallo dice página, ancho, selector y valor, como la tabla de `mediciones.md`.

## Criterios de aceptación (globales; cada PR añade los suyos)
- [x] Recorridos: un e2e por tarea (R1-R6) cuenta los clics desde `/`, `/fauna/hides` y `/luz/spot/<id>` y llega en
      ≤ 2 (R1 con geolocalización simulada y permiso concedido).
- [x] Sin JS, el HTML de `/`, `/luz/calendario`, `/fauna/hides` y `/luz/via-lactea` lleva la barra común con el
      `aria-current` correcto y el enlace «Cerca de mí» a `/zona?volver=…`.
- [x] «Cerca de mí» visible sin abrir nada en `/`, `/luz/dia/1/atardecer` y `/fauna` a 1366 px y en Pixel 7
      (capturas), y con ubicación cada lista dice que va por cercanía.
- [x] La ubicación nunca va en una URL con más de 1 decimal salvo `punto=` de la Vía Láctea y alinear; la cookie
      `rasante_cerca` tiene 1 decimal; ninguna petición a un tercero la lleva (e2e que intercepta peticiones).
- [x] `/luz/via-lactea?punto=40.4168,-3.7038` contesta con una frase que tiene día, ventana, rumbo en palabras y
      grados, altura y «lo mejor», aunque el cielo sea «mal».
- [x] Ningún `useMapaBase(…, "ign")` ni `IGN_MTN` en `src/`; todos los mapas importan los marcadores comunes (031b).
- [x] `e2e/escritorio.spec.ts` en verde en 1366, 1440, 1920 y Pixel 7, sin excepciones (031d2).
- [x] Los e2e que existen se adaptan; ninguno se salta (`test.skip`/`fixme` nuevos: cero).
- [x] Contraste AA y temas (claro, oscuro, rojo) siguen en verde (`contraste.spec.ts`, `tema.spec.ts`).

## Datos
Sin datos nuevos ni cambios en `rasante/`. `lib/provincias.ts`: 52 capitales con lat/lon (dominio público, IGN
Nomenclátor o Wikidata, CC0), unos 3 KB. `/sitios` busca en `lugares.json` y `spots.geojson` que ya se sirven. La
cookie `rasante_cerca` no se guarda en el servidor. Vercel: dos rutas dinámicas ligeras más (`/zona`, `/sitios`);
`/luz/via-lactea` ya era dinámica (la `respuestaVia` añade unos 30 `noche()` por petición en el peor caso, del mismo
orden que el calendario actual, que pasa a calcularse solo para el `<details>`, en el servidor igual). Las teselas
del IGN dejan de pedirse.

## Diseño
Las maquetas ASCII de arriba son el diseño. Capturas «después» en `docs/diseno/031/despues/<ancho>/<pagina>.png`
con los mismos nombres que «antes» (1366, 1440, 1920, `movil`), tema claro; y oscuro y rojo de portada, `/luz` y
Vía Láctea en 1440 y móvil.

## Plan de PR (en este orden; uno cada uno, pequeños)
Cada PR rebasa sobre `main` antes de abrir: la incidencia de la previsión (PR #71) toca `src/app/luz/page.tsx`,
`VistaDia.tsx`, `TiraDias.tsx`, `Almanaque.tsx` y las etiquetas hoy/mañana de `/luz`; la 028 (fase 4) toca fichas de
sitio y `/luz/dia/*/astro`. Si llegan antes, se respeta lo suyo; si no, 031 no los toca más de lo necesario.
Orden: **031d1 primero** (prioridad alta, independiente; su ficha está con 031d2, al final), luego 031a, 031b, 031c y
031d2.

### 031a — Navegación común y «Cerca de mí» (grande: `revisor`)
- Alcance: navegación única (menú de escritorio, barra común de cinco, pestañas, migas); fuera `.mundos`; `/mas`
  común y redirecciones de `/luz/mas` y `/fauna/mas`; portada con línea de zona arriba e «Ir directo»; `ui/CercaDeMi`
  en cabecera, portada, `/luz` y `/fauna`; cookie `rasante_cerca` (1 decimal) y `/fauna?cerca=` a 1 decimal; orden
  por cercanía visible en Luz; `/zona` sin JS (página + `route.ts`) con provincia o comunidad; `lib/provincias.ts`;
  «Ir a un sitio» (`/sitios?q=`: dinámica, busca sin acentos ni mayúsculas en nombres de spots y lugares, un
  resultado → redirige a su ficha, varios → lista de 20 con modo y provincia, ninguno → «No hay ningún sitio con
  ese nombre» y la portada); `/fauna/aqui` titulada «Qué veo aquí un día». Decisión 0036.
- Ficheros: `src/ui/Navegacion.tsx`, `src/ui/Migas.tsx` (nuevo), `src/ui/Pestanas.tsx` (nuevo), `src/ui/CercaDeMi.tsx`
  (nuevo; sale `src/features/consulta/CercaDeMi.tsx`), `src/app/layout.tsx`, `src/app/page.tsx`,
  `src/features/consulta/{FiltroZona,ZonaPortada,portada}.ts(x)`, `src/features/fauna/FiltroFauna.tsx`,
  `src/app/fauna/page.tsx`, `src/app/fauna/aqui/page.tsx`, `src/app/mas/page.tsx` (nuevo), `src/app/luz/mas/page.tsx`
  y `src/app/fauna/mas/page.tsx` (redirigen), `src/app/zona/{page.tsx,route.ts}` (nuevos), `src/app/sitios/page.tsx`
  (nuevo), `src/lib/{ubicacion,zona,provincias}.ts`, `src/features/spots/filtro.ts`, `src/estilos/03-cabecera.css`,
  `12-diseno.css`, `04-portada.css`.
- Criterios: los de R1, R2, R4-R6; sin JS, barra y enlace a `/zona` en el HTML; `/zona?provincia=Zamora&volver=/fauna`
  pone `rasante_cerca=41.5,-5.7` y redirige a `/fauna`; `volver=//otro.sitio` se ignora; con permiso denegado sale el
  formulario de provincia abierto; `/sitios?q=gollorio` lleva a la ficha; «Olvidar» borra las dos cookies y el
  `localStorage`.
- E2E a adaptar: `navegacion.spec.ts` (cinco accesos, pestañas, migas, sin `.mundos`, con y sin JS), `portada.spec.ts`
  («Ir directo», línea de zona, cookie de cercanía), `fauna.spec.ts` (`cerca` a 1 decimal, título de `/fauna/aqui`),
  `luz.spec.ts` y `luz-momento.spec.ts` (cerca visible, orden por cercanía), `finde.spec.ts`, `web.spec.ts`
  (redirecciones de `mas`); nuevos `cerca.spec.ts` (geolocalización simulada, denegada, `/zona`) y
  `recorridos.spec.ts` (R1-R6).
- Capturas «después»: `portada`, `luz`, `fauna`, `fauna-aqui`, `luz-mas`→`mas`, `luz-alinear`, `luz-spot` en los
  cuatro anchos; `portada` y `luz` en oscuro y rojo.

### 031b — Un solo mapa (grande: `revisor`)
- Alcance: `ui/mapa/Mapa.tsx` y `ui/mapa/marcadores.ts`; `useMapaBase` sin `Fondo`; `MapaSpots`, `MapaFicha`,
  `MapaEventos`, `PuntoSelector` con los marcadores comunes; la carta con la maqueta lista + mapa y la cuadrícula
  como capa; `/fauna` con mapa de lugares numerados; poda de lo de «Se borra». Decisión 0037.
- Ficheros: `src/ui/mapa/*`, `src/features/spots/componentes/{MapaSpots,MapaFicha,MapaSpot}.tsx`,
  `src/features/vialactea/PuntoSelector.tsx`, `src/features/carta/{CartaEspana,FichaCelda}.tsx`,
  `src/app/fauna/{page,carta/page}.tsx`, `src/features/fauna/FilaLugar.tsx`, `src/estilos/{06-mapa,13-carta}.css`,
  `src/app/fuentes/page.tsx` o `src/ui/TablaFuentes.tsx`.
- Criterios: los del inventario; la carta conserva todo su estado en la URL (especie, mes, día, celda, capas, centro,
  zoom) y sus enlaces viejos redirigen; el número del marcador de `/fauna` coincide con la fila; las especies
  sensibles salen con la misma resolución que hoy (e2e con una de `sensibles.ts`); la carta se usa con teclado
  (cuadrícula elegible desde la lista «las más altas»).
- E2E a adaptar: `carta.spec.ts` (sin hoja arrastrable, panel + mapa, capa de fauna apagable), `fauna.spec.ts` (mapa
  en Dónde ir), `luz.spec.ts` y `luz-ficha.spec.ts` (marcadores comunes), `hides.spec.ts`, `via-lactea.spec.ts`
  (marcador del punto), `componentes.spec.ts`.
- **Hecho (031b)**: criterios cumplidos: la carta conserva el estado en la URL y sus enlaces viejos redirigen; el número
  del marcador de `/fauna` coincide con la fila (e2e); lince con la misma resolución de 10 km (e2e); carta con teclado
  («las más altas»); sin hoja arrastrable; capa de fauna apagable. Además, de la revisión de 031a: `/zona?ccaa=` vacío
  borra la zona, `ccaa` se valida antes de tocar cookies, `rasante_cerca` con `Secure` en HTTPS, y los `<details>` de
  «Cerca de ti» y «Más» se cierran al navegar (con `aria-current` en «Más»). Capturas en `docs/diseno/031/despues/b/`.
- Capturas «después»: `fauna`, `fauna-carta` (con y sin especie), `fauna-lugar`, `fauna-hides`, `luz`, `luz-spot`,
  `via-punto`, en los cuatro anchos.

### 031c — La Vía Láctea respondiendo a la pregunta (grande: `revisor`)
- Alcance: `respuestaVia()` y su frase; `Dibujo.tsx`; orden nuevo de `/luz/via-lactea` (frase, dibujo, cielo aparte,
  otras noches, objeto, calendario plegado); noche por defecto = próxima buena; `noche=` con selector de fecha; el
  detalle de una noche fundido; uso de `rasante_cerca` sin punto; las noches buenas por `clase`, no por `colorDe`.
- Ficheros: `src/features/vialactea/{respuesta.ts (nuevo),Dibujo.tsx (nuevo),Vistas.tsx,resumen.ts,consulta.ts}`,
  `src/app/luz/via-lactea/page.tsx`, `src/estilos/15-via-lactea.css`; `src/features/alinear/via.ts` solo si hay que
  exportar algo (sin cambiar sus números).
- Criterios: la frase tiene día con nombre, ventana, rumbo en palabras y grados, altura y «lo mejor», y sus números
  coinciden con `noche()`/`posicionNucleo()` (prueba pura para Madrid, La Palma y Oviedo); «lo mejor» cae dentro de
  la ventana y es su altura máxima; en diciembre sin `noche` salta a la primera noche buena de marzo (o la que dé el
  cálculo) y lo dice; con luna llena pedida, «la luna lo tapa» y la próxima; con el núcleo bajo el relieve de un
  spot, la ventana lo respeta; la noche del cambio de hora de marzo y la de octubre dan horas locales correctas;
  Canarias, una hora menos; sin JS, la misma frase en el HTML; el dibujo tiene `aria-label` igual a la frase; Madrid
  contesta aunque su cielo sea «mal» y enlaza al oscuro más cerca; «Sobre un objeto desde aquí» abre alinear con el
  punto y `astro=via`.
- E2E a adaptar: `via-lactea.spec.ts` (los casos de arriba; `colorDe` sigue probado para el veredicto),
  `alinear.spec.ts` (llegada con punto), `rejilla.spec.ts` si cambia el orden de bloques.
- Capturas «después»: `via-lactea` (sin punto), `via-punto` (Madrid), Fuencaliente, una noche de diciembre y una de
  luna llena, en los cuatro anchos.

Estado de 031c (hecha, PR abierto; capturas en `docs/diseno/031/despues/c/`):
- [x] Frase con día, ventana, rumbo en palabras y grados, altura y «lo mejor»; números de `noche()`/`posicionNucleo()`
      (prueba pura para Madrid, La Palma y Oviedo en `e2e/via-respuesta.spec.ts`); «lo mejor» dentro de la ventana y máximo.
- [x] Sin `noche` en diciembre salta a la próxima noche buena (abril en Madrid, marzo en La Palma) y lo dice; luna llena
      pedida: «la luna lo tapa» y la próxima; relieve del spot respetado; cambio de hora de marzo y octubre; Canarias.
- [x] Sin JS la misma frase; dibujo con `aria-label` igual a la frase; Madrid contesta con cielo «mal» y enlaza al oscuro.
- [x] «Sobre un objeto desde aquí» abre alinear con el punto y `astro=via` (`alinear.spec.ts`).
- [x] Otras noches buenas por `clase`; «Ver más» (`mas=`); calendario plegado que marca la noche mostrada; fecha con
      «Ver esa noche» y anterior/siguiente; uso de `rasante_cerca` sin punto.
- Desviaciones: la frase dice «la noche del sábado 6 de marzo» (día de la tarde); la escala de la ventana no baja un
  peldaño en «corta» (no hay escala en la ventana: la frase dice «solo un rato»); `PuntoSelector.tsx` no se toca (lo
  adapta 031b): su botón sigue siendo «Dónde estoy»; en la noche mostrada, «Cambiar» abre el selector con `cambiar=1`.

### 031d1 — La fila del ranking (prioridad alta; mediano: sin `revisor`, lo prueba `verificador`)
Puede ir antes que 031a-c: no depende de ellos.
- Alcance: los cinco puntos de «La fila del ranking» (columna de la cifra a 6 rem, motivo en 2 líneas con
  `line-clamp`, `fraseFila` con su tabla, números en la sans con `tabular-nums`, comprobado en todas las listas).
- Ficheros: `src/features/spots/frase.ts` (nuevo), `src/features/spots/{ranking,tipos}.ts`,
  `src/features/clima/habitual.ts`, `src/features/spots/componentes/Ranking.tsx`, `src/app/luz/noche/page.tsx`,
  `src/app/buscar/page.tsx`, `src/app/plan/page.tsx`, `src/app/luz/datos-ranking/[d]/[tipo]/route.ts`,
  `src/app/luz/datos-habitual/[mes]/[tipo]/route.ts`, `src/estilos/{01-tokens,05-ranking,14-rasante,16-componentes}.css`
  (y el CSS de `LuzCerca` si usa `--f-datos`), `e2e/escritorio.spec.ts` (nuevo, solo el caso de la fila),
  `e2e/frase-fila.spec.ts` (nuevo).
- Criterios: los de «Criterios de 031d1», arriba.
- E2E a adaptar: `luz.spec.ts` y `componentes.spec.ts` si comprueban el texto del motivo o el `title` de la fila;
  `buscar`/`plan` si miran `.por-que`.
- Capturas «después»: `luz` a 1366, 1440 y Pixel 7, claro y oscuro.

### 031d2 — Tipografía y escritorio (mediano: sin `revisor`, lo prueba `verificador`)
- Alcance: los diez arreglos de la tabla (el 2 y el 3 ya los hizo 031d1), la escala tipográfica, `--medida`,
  `--t-rotulo` a 0,8125 rem, el medidor y el resto de `escritorio.spec.ts`; `docs/diseno/sistema.md` al día
  (tipografía, espacio, la fila de 031d1, navegación de 031a, mapa de 031b).
- Ficheros: `src/estilos/{01-tokens,02-base,03-cabecera,04-portada,05-ranking,07-ficha,08-pie-y-textos,11-calendario,
  12-diseno,16-componentes}.css`, `e2e/escritorio.spec.ts` (amplía el de 031d1) y
  `e2e/util/{medidor,medidor-excepciones}.ts` (nuevos), `playwright.config.ts` (proyectos por ancho),
  `docs/diseno/sistema.md`.
- Criterios:
  - [x] `escritorio.spec.ts` en verde sin excepciones, con el caso de la fila de 031d1 intacto.
  - [x] Ningún texto visible por debajo de 13 px (`--t-rotulo` a 0,8125 rem; el medidor lo vigila).
  - [x] Los diez arreglos de la tabla, la escala tipográfica y `--medida`; `sistema.md` al día.
  - [x] Capturas «después» y `mediciones.md` «después» con la tabla vacía, en `docs/diseno/031/despues/d2/`.
- **Hecho (031d2)**: el medidor (`e2e/util/medidor.ts`) corre en 30 páginas a 1366, 1440, 1920 y Pixel 7 (proyectos
  `escritorio-1440` y `escritorio-1920` en `playwright.config.ts`) con `medidor-excepciones.ts` vacío. Desviaciones:
  `--medida` es **32em**, no 68ch (en `ch` el resultado dependía de la fuente: 68ch daba 80-84 caracteres por línea y 62ch aún 80 en la CI, contra el criterio de 80);
  los `h1` piden interlineado ≥ 1,15 (la spec fija 1,15 y a la vez exige 1,25 a todo texto de dos líneas); el medidor
  no cuenta como «tarjetas» las celdas de tabla, las barras anuales ni las rejillas de días (`.noches-rejilla`, de
  `15-via-lactea.css`, que es de 031c); `li` con `max-width: var(--medida)` solo si no tiene clase (las filas de lista
  en tarjeta siguen a todo el ancho); el pie dice «dónde fotografiar» (81 caracteres en una línea eran 81 por línea).
  Capturas recortadas a 680 px (escritorio) y 1300 px (móvil) y a 12 colores para caber en 5 MB.
- E2E a adaptar: `componentes.spec.ts` (cifra de fila), `contraste.spec.ts` (tamaños nuevos), `luz.spec.ts`.
- Capturas «después»: las 31 páginas en los cuatro anchos (repite el juego de «antes») y `mediciones.md` «después»
  generado por el medidor, con la tabla vacía.

### Cierre (13-12-2026)
Comprobado con Playwright contra el build de `main` (`recorridos`, `cerca`, `navegacion`, `via-lactea`, `via-respuesta`,
`escritorio` en 1366, 1440, 1920 y Pixel 7: todo en verde). R3 no tenía su e2e: añadido en `e2e/recorridos.spec.ts`.
Huecos pequeños que salieron y se arreglaron en el cierre: el titular (`.titular { order: 1 }`) quedaba **detrás** de la
respuesta en la Vía Láctea, en Sobre un objeto, `/buscar` y `/plan`; el número de la fila de fauna se partía en dos
líneas en el móvil; la barra inferior tapaba lo desplazado a la vista (`scroll-padding-bottom`). Resumen, tablas y
capturas en `docs/diseno/031/resumen.md` y `docs/diseno/031/despues/final/`.

## Notas de implementación
- Riesgo: la navegación común cambia la forma de toda la web a la vez; 031a debe pasar `navegacion.spec.ts` con y sin
  JS antes de tocar nada más, y las capturas de los cuatro anchos son obligatorias.
- Riesgo: la carta es el componente más grande (492 + 259 líneas); 031b la adapta, no la reescribe: el estado, la
  ficha de celda y las capas se quedan; cambia la maqueta, la base y los marcadores.
- Riesgo: `respuestaVia` multiplica cálculos si se pide la lista con muchas noches; tope de 32 noches calculadas
  fuera del calendario.
- `/sitios` y `/zona` no guardan nada; `/zona/route.ts` solo pone cookies y valida `volver`.
- La numeración: la incidencia del PR #71 también usa el número 031 (`031-incidencia-prevision-parada.md`) y la
  decisión 0035; esta spec sigue como 031 por encargo y sus decisiones son la 0036 y la 0037.

## Preguntas para Pablo
Ninguna bloquea; se ha elegido lo de cada una:
1. **Sin conmutador Luz/Fauna aparte** (0036 modifica la 0033): el menú común hace de conmutador. Si lo echas de
   menos, vuelve como dos pestañas en la cabecera del móvil sin tocar lo demás.
2. **Fuera el topográfico del IGN** en la carta (0037): un solo mapa. Si quieres el relieve, la opción sería una capa
   «Relieve» igual en todos los mapas (otro PR), no un mapa distinto para Fauna.
3. **«Noche» abre en la Vía Láctea**, no en «Esta noche». Si prefieres lo contrario, es cambiar la ruta de la entrada.
4. **Provincia o comunidad** para quien no da la ubicación: la provincia te sitúa en su capital. ¿Te vale o prefieres
   pinchar en un mapa?
5. **El dibujo de la Vía Láctea** son tres puntos (empieza, lo mejor, acaba) sobre el horizonte, sin la banda, para
   no cruzar la línea del «no planificador» (0031). ¿Suficiente?
