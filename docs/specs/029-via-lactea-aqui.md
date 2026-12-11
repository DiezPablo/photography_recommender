# 029 — La Vía Láctea aquí: cómo se ve en un punto y en qué noches

Estado: en curso (029a y 029b hechas; falta publicar la rejilla cuando D. Lorenz dé permiso)
Modo: Luz
Situación del fotógrafo: un finde | un viaje (también la víspera de una noche concreta)

## Problema
Saber si en un sitio se verá la Vía Láctea es complicado en todas las apps: hay que cruzar a mano la contaminación
lumínica, la luna, las horas de noche cerrada y la altura del núcleo. Pablo quiere elegir un punto del mapa y leer en
lenguaje llano cómo de bien se ve allí y qué noches son buenas. Para la noche manda el cielo del sitio, no la
previsión: las nubes, solo como estadística del mes (decisión 0031). Es «dónde y cuándo», no un planificador de toma.

## Alcance
Página nueva `/luz/via-lactea?punto=lat,lon[&spot=<id>][&noche=AAAA-MM-DD]` (dinámica, como `/luz/alinear`).
Funciona sin JavaScript. Dos PR:

### 029a — Rejilla de contaminación lumínica (pipeline, sin interfaz)
- Orden nueva (`python -m rasante cielo-rejilla` o similar) que muestrea el atlas de D. Lorenz con lo que ya hay en
  `rasante/cielo/contaminacion.py` (`_tesela`, `PALETA`, `_color_mas_cercano`; el voto por moda de `contaminacion`)
  en una rejilla regular de lat/lon, en dos cajas: península + Baleares (35,5–44,0 N; 9,5 O–4,5 E) y Canarias
  (27,5–29,5 N; 18,5–13,0 O). Fuera del dominio del atlas (mar, tesela 404): 0 = sin dato.
- Qué guarda cada celda y el paso dependen de la pregunta 1. Por defecto, la opción prudente: **solo la clase de
  Bortle aproximado (1–9) y un paso de 1/60° (~2 km)**; ni zona ni brillo SQM. El paso es una constante.
- Sale `cielo_rejilla.json` con `escribir_json`: cabecera (`generado`, `fuente`, `atribucion`, `paso`, `valor`) y por
  caja `lat_max`, `lon_min`, `filas`, `columnas` y las filas en RLE (pares valor–repeticiones). Sin NaN.
- Workflow `luz_cielo.yml`: descarga las teselas (con caché de Actions) y genera la rejilla. Con la entrada
  `publicar` (falso por defecto) la sube a la release `datos` con `publicar_release.sh`, solo si el contenido cambió
  (hash sin `generado`); sin ella, queda como artefacto del job. **Solo `workflow_dispatch` hasta que Pablo responda
  la pregunta 1**; después, cron mensual con `publicar`.
- En el resumen del job: concordancia de la rejilla con el `contaminacion.bortle` de los spots de `spots.geojson`.

### 029b — La página (web)
- **Elegir el punto**: formulario con `punto` (texto, lo lee `leerPunto` de `features/alinear/alinear.ts`); con JS,
  un mapa Leaflet (`ui/mapa/useMapaBase.ts`) donde un clic elige el punto y «Dónde estoy» (geolocalización, como en
  la 027b). Sin punto: el formulario, el mapa y dos ejemplos de un clic (el faro de Fuencaliente, Bortle 2, y uno
  regular cerca de Madrid). Fuera de España (`enEspana`): aviso y nada más.
- **Cómo se ve aquí** (titular): muy bien / bien / regular / mal, con sus motivos en una línea cada uno:
  - Cielo: Bortle de la rejilla. 1–2 muy bien, 3 bien, 4 regular, 5 o más mal. Sin rejilla (pregunta 1, ver «Datos»):
    el Bortle del spot del catálogo a menos de 15 km (`cieloCerca` de `features/alinear/datos.ts`, «del spot X a
    N km»); sin ninguno, «no sabemos cómo es el cielo aquí» y enlace al mapa del atlas.
  - Cúpula de luz hacia donde va el núcleo (rumbos 150°, 180° y 210° a 10, 20, 35, 50 y 75 km, sobre la rejilla):
    la misma regla que `cupula()` del pipeline, pasada a Bortle: hay cúpula si `bortle − km/16 ≥ 5,5` y supera en 1
    o más al Bortle del punto. Si la hay, baja un nivel: «cúpula de luz hacia el sudeste (≈ Bortle 7 a 35 km)».
    Sin rejilla no se calcula.
  - Relieve, solo con spot del catálogo (`spot=<id>`, o el punto a menos de 200 m de un spot): el `horizonte` de
    `spots.geojson`. Si entre 150° y 210° el relieve llega a la altura máxima del núcleo menos 2°: «mal: el relieve
    tapa el núcleo». Si en ese arco pasa de 10°, baja un nivel. Fuera del catálogo: «el horizonte no lo conocemos:
    busca el sur despejado».
  - Con nivel regular o mal: «Cielo más oscuro cerca: <spot> (≈ Bortle N, a X km hacia el norte)», el spot del
    catálogo con Bortle ≤ 3 más cercano (hasta 150 km), enlazado a su «La Vía Láctea aquí».
- **Calendario de los próximos 12 meses** (desde el mes actual, como la 026): una celda por noche (fecha de la
  tarde), con color y, por accesibilidad, también símbolo o texto (no solo color):
  - Minutos útiles de una noche: sol a −18° o menos, núcleo a 10° o más (o por encima del relieve en su azimut, si se
    conoce) y luna bajo el horizonte o con menos del 15 % iluminado. Mismas constantes que `via.ts`
    (`ALTURA_MINIMA_NUCLEO`, `SOL_NOCHE`, `LUNA_MAXIMA`), exportadas, no copiadas.
  - Noche **buena**: 2 h útiles o más y el núcleo a 15° o más en ellas. **Corta**: de 30 min a 2 h, o buena pero con
    el núcleo por debajo de 15°. **Nada**: menos de 30 min.
  - Color = noche × sitio: buena → verde con sitio muy bien o bien, amarillo con regular, gris con mal; corta →
    amarillo (gris con sitio mal); nada → gris. Sin dato de cielo, solo la noche.
  - Cada mes, una línea de nubes de `clima.json` (serie `noche`, punto más cercano con `climaDe`): «7 de cada 10
    noches de junio suelen estar despejadas» (redondeo a décimas; sin dato, no sale). Las nubes no cambian colores.
  - Meses sin noches útiles en bloque: una línea («de noviembre a febrero el núcleo no sale de noche»); su forma, la
    de `diseno`.
- **Mejores ventanas**, arriba, en una frase cada una: las 3 rachas más largas de noches verdes seguidas (3 o más),
  en orden de fecha: «Del 3 al 14 de junio, de 23:40 a 4:10, muy bien». Horas: las útiles de la noche central,
  redondeadas a 10 min; la palabra final es el nivel del sitio. Sin verdes, las 3 rachas amarillas más largas con
  «regular»; sin ninguna, «En los próximos doce meses no hay noches buenas desde aquí» y el cielo más oscuro cerca.
- **Detalle de una noche** (`noche=AAAA-MM-DD`; cada celda enlaza aquí, con anterior y siguiente):
  - Noche cerrada de HH:MM a HH:MM.
  - Cuándo aparece el núcleo (cruza 10° o el relieve), cuándo está más alto y cuándo deja de servir (se oculta o
    amanece), cada uno con hora, altura y hacia dónde mirar en palabras y grados («sudeste, 135°»; `rumboTexto` de
    `calculo.ts`).
  - La luna: «no molesta en toda la noche», «molesta hasta las 0:30, cuando se pone» o «desde las 2:10, cuando
    sale (40 % iluminada)».
  - Las horas útiles y la línea de nubes del mes.
- Enlace «Sobre un objeto»: `/luz/alinear?astro=via&punto=lat,lon` (sin altura del objeto: la pone el usuario).
- **Entradas**: en la ficha del spot, solo un enlace «La Vía Láctea aquí» (`?punto=…&spot=<id>`), sin tocar nada
  más de la ficha; en la vista Noche de `/luz` (`/luz/dia/<d>/astro`), un enlace bajo el selector, sin tocar el
  selector (si la fase 2 rehace esa vista, el enlace va donde ella diga). `/fuentes` cita la rejilla derivada.
- **Fuera de alcance**: catálogo nuevo de sitios nocturnos (fase 4); previsión de nubes por punto (ninguna llamada a
  Open-Meteo); encuadres, focales, arco completo de la Vía Láctea o realidad aumentada; horizonte del relieve para
  puntos fuera del catálogo; cambios en el selector de `/luz`, en la ficha general del spot o en `/luz/alinear`.

## Criterios de aceptación
### 029a
- [x] Test sin red con una tesela sintética (PIL, en el test): cada color de `PALETA` da su Bortle, la moda gana a un
      píxel suelto y el RLE se decodifica igual que se codificó.
- [x] `cielo_rejilla.json` no guarda zona ni SQM si la pregunta 1 sigue con la opción prudente (test del esquema) y
      pesa menos de 1,5 MB comprimido (test con la rejilla sintética escalada o comprobación en el job).
- [~] `luz_cielo.yml` solo (workflow hecho; el ≥ 90 % se mide en la primera ejecución a mano) con `workflow_dispatch` y `publicar` falso por defecto en el diff; en el resumen de una
      ejecución, ≥ 90 % de los spots con el mismo Bortle que su `contaminacion.bortle` y el resto a ±1.
- [x] `make check` en verde.

### 029b
- [x] Test (puro, astronomía real): en Madrid, la noche de luna nueva de julio de 2027 es buena y la de luna llena,
      nada; ninguna noche de diciembre tiene minutos útiles; en las noches útiles el núcleo está a ≥ 10° y el sol a
      ≤ −18° en los extremos del tramo (±2 min).
- [x] Test: en un año, La Palma (Fuencaliente) tiene más noches buenas que Oviedo.
- [x] Test (rejilla sintética): Bortle 2 → muy bien, 3 → bien, 4 → regular, 6 → mal; una celda de Bortle 8 a 20 km
      al sur baja un nivel y la misma a 75 km no; un horizonte sintético de 25° al sur da «el relieve tapa el núcleo».
- [x] Test: las ventanas salen ordenadas por fecha, con la frase del ejemplo y las horas de la noche central; 68 % en
      `clima.json` → «7 de cada 10».
- [x] Test: los 365 días de un punto se calculan en menos de 1 s.
- [x] E2E sin JavaScript (móvil y escritorio, con captura): el ejemplo de Fuencaliente muestra el nivel, las
      ventanas, el calendario con nubes por mes, y una celda lleva al detalle con aparición, máximo, rumbo en grados
      y la luna; el enlace a «Sobre un objeto» lleva `astro=via` y el punto.
- [x] E2E: la ficha de un spot y la vista Noche de `/luz` enlazan a la página (la ficha con su punto y su spot; la vista Noche sin punto, que se elige allí); ningún otro cambio en
      el diff de la ficha ni del selector.
- [x] Sin llamadas a Open-Meteo en el diff (ni en servidor ni en navegador).
- [x] `make check` y la e2e en verde.

## Datos
- **Contaminación**: atlas mundial del brillo artificial del cielo de D. Lorenz (2025, VIIRS), el mismo de
  `rasante/cielo`. **No publica licencia** (`docs/datos/fuentes.md`): hoy solo publicamos su Bortle por spot en
  `spots.geojson`; una rejilla de toda España en la release pública es redistribuir sus datos a otra escala.
  Opción prudente, que se implementa por defecto: escribir al autor pidiendo permiso y, mientras, **no publicar** la
  rejilla (`luz_cielo.yml` a mano y como artefacto); si lo da o Pablo decide publicar, solo clases de Bortle a ~2 km, con
  atribución en `/fuentes` y en la página. 029b funciona sin rejilla (spot a ≤ 15 km, sin cúpula). Descartado: leer
  sus teselas al vuelo desde Vercel (no redistribuye, pero carga su web en cada consulta y nos ata a ella).
- **Nubes**: `clima.json` (ERA5 2021-2025, rejilla de 0,5°, serie `noche` = al menos 3 h seguidas despejadas). Ya
  publicado; sin fuente nueva ni llamadas por punto.
- **Relieve y spots**: `horizonte` y `contaminacion` de `spots.geojson` (ya publicado).
- **Tamaño**: rejilla de ~470 000 celdas a 1/60° (~1,9 M a 1/120°); en RLE comprimida, del orden de cientos de KB.
  Va a la función de `/luz/via-lactea` en `outputFileTracingIncludes` con `spots.geojson.gz` (630 KB) y
  `clima.json.gz`; la descarga del prebuild la incluye (opcional: si no está, la página no la usa). Página dinámica:
  ninguna página nueva en el build ni por ISR (decisión 0002).

## Preguntas abiertas (Pablo)
1. **Licencia del atlas**: ¿escribes a D. Lorenz pidiendo permiso para publicar una rejilla derivada (clases de
   Bortle a ~2 km, con atribución)? Mientras no conteste, ¿esperamos (029b usa el spot a ≤ 15 km y no hay cúpula) o
   publicamos ya la rejilla gruesa? Propuesta: escribirle y esperar.
2. **Umbrales**: ¿valen Bortle 1–2 muy bien, 3 bien, 4 regular y 5 o más mal, y noche buena = 2 h o más con el
   núcleo a 15° o más, sin luna? Si no contestas, se implementan así.

## Diseño
Hecho sin `diseno` (029b): titular con ✓/~/✗ como la 0030, calendario por meses con casillas de 7 columnas (día,
símbolo ✓ ~ – y `aria-label`, no solo color), mapa Leaflet bajo el formulario. Una noche es «buena» si tiene 2 h útiles
y el núcleo llega a 15° en ellas; el umbral del núcleo es el mayor entre 10° y el relieve del spot en su azimut. Pendiente
de `diseno` (revisión): titular de nivel con motivos (¿mismos ✓/~/✗ de la 0030?), calendario de 365
celdas legible en móvil y sin depender del color, línea de nubes por mes, frase de ventanas, detalle de noche y mapa
para elegir punto. Reutilizar `.dia-plan`, `.item-plan` y `.destacada` de las 025/026 donde encajen.

## Notas de implementación
- 029a: `rasante/cielo/rejilla.py` (o junto a `contaminacion.py`), su orden en el CLI, `luz_cielo.yml`, test.
- 029b: `src/features/vialactea/` con `noches.ts` (puro: minutos útiles por noche con `posicionNucleo` de `via.ts` y
  `posicion` de `calculo.ts`; buscar cruces con bisección, no muestreo al minuto, para caber en 1 s),
  `cielo.ts` (puro: nivel, cúpula, relieve), `rejilla.ts` (decodificar y consultar), `datos.ts` (`server-only`),
  componentes; `src/app/luz/via-lactea/page.tsx` (`force-dynamic`); `next.config.ts`; `lib/fuentes.ts`.
- Zona horaria con `zonaHoraria` de `lib/sol.ts` (Canarias).
- Si 029b no cabe en una sesión: primero página sin mapa (formulario, nivel, calendario, detalle) y luego el mapa
  y las entradas.
