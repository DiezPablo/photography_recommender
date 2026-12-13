# 029 — La Vía Láctea aquí: cómo se ve en un punto y en qué noches

Estado: hecha (029a retirada; 029b, 029c y 029d hechas). Enmendada el 12-12-2026 (decisión 0038):
el cielo de un punto cualquiera es una estimación propia a partir de la población, sin rejilla del atlas ni VIIRS.
Modo: Luz
Situación del fotógrafo: un finde | un viaje (también la víspera de una noche concreta)

## Problema
Saber si en un sitio se verá la Vía Láctea es complicado en todas las apps: hay que cruzar a mano la contaminación
lumínica, la luna, las horas de noche cerrada y la altura del núcleo. Pablo quiere elegir un punto del mapa y leer en
lenguaje llano cómo de bien se ve allí y qué noches son buenas. Para la noche manda el cielo del sitio, no la
previsión: las nubes, solo como estadística del mes (decisión 0031). Es «dónde y cuándo», no un planificador de toma.

## Alcance
Página nueva `/luz/via-lactea?punto=lat,lon[&spot=<id>][&noche=AAAA-MM-DD]` (dinámica, como `/luz/alinear`).
Funciona sin JavaScript. Cuatro PR: 029a (retirada), 029b (hecha), 029c y 029d.

### 029a — Rejilla de contaminación lumínica (RETIRADA por la 029c, decisión 0038)
Se hizo una orden `cielo-rejilla` que muestreaba el atlas de D. Lorenz en una rejilla de ~2 km y el workflow
`luz_cielo.yml` (solo a mano, sin publicar). Pablo decide no usar rejilla del atlas ni VIIRS (licencia dudosa y cuenta
de pago): la rejilla no llegó a publicarse y se borra en la 029c. El atlas se queda solo para el `contaminacion` de
cada spot en `spots.geojson`, como antes de esta spec.

### 029b — La página (web) — hecha
- **Elegir el punto**: formulario con `punto` (texto, lo lee `leerPunto` de `features/alinear/alinear.ts`); con JS,
  un mapa Leaflet (`ui/mapa/useMapaBase.ts`) donde un clic elige el punto y «Dónde estoy» (geolocalización, como en
  la 027b). Sin punto: el formulario, el mapa y dos ejemplos de un clic (el faro de Fuencaliente, Bortle 2, y uno
  regular cerca de Madrid). Fuera de España (`enEspana`): aviso y nada más.
- **Cómo se ve aquí** (titular): muy bien / bien / regular / mal, con sus motivos en una línea cada uno:
  - Cielo: ≈ Bortle 1–2 muy bien, 3 bien, 4 regular, 5 o más mal. De dónde sale el Bortle: lo cambia la 029d.
  - Cúpula de luz hacia donde va el núcleo (rumbos 150°, 180° y 210° a 10, 20, 35, 50 y 75 km): la misma regla que
    `cupula()` del pipeline, pasada a Bortle: hay cúpula si `bortle − km/16 ≥ 5,5` y supera en 1 o más al Bortle del
    punto. Si la hay, baja un nivel: «cúpula de luz hacia el sudeste (≈ Bortle 7 a 35 km)». Desde la 029d se calcula
    con la estimación.
  - Relieve, solo con spot del catálogo (`spot=<id>`, o el punto a menos de 200 m de un spot): el `horizonte` de
    `spots.geojson`. Si entre 150° y 210° el relieve llega a la altura máxima del núcleo menos 2°: «mal: el relieve
    tapa el núcleo». Si en ese arco pasa de 10°, baja un nivel. Fuera del catálogo: «el horizonte no lo conocemos:
    busca el sur despejado».
  - Con nivel regular o mal: «Cielo más oscuro cerca: <spot> (≈ Bortle N, a X km hacia el norte)», el spot del
    catálogo con Bortle ≤ 3 más cercano (hasta 150 km), enlazado a su «La Vía Láctea aquí». Sigue con el Bortle del
    atlas de los spots (no con la estimación).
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
  - Meses sin noches útiles en bloque: una línea («de noviembre a febrero el núcleo no sale de noche»).
- **Mejores ventanas**, arriba, en una frase cada una: las 3 rachas más largas de noches verdes seguidas (3 o más),
  en orden de fecha: «Del 3 al 14 de junio, de 23:40 a 4:10, muy bien». Horas: las útiles de la noche central,
  redondeadas a 10 min; la palabra final es el nivel del sitio. Sin verdes, las 3 rachas amarillas más largas con
  «regular»; sin ninguna, «En los próximos doce meses no hay noches buenas desde aquí» y el cielo más oscuro cerca.
- **Detalle de una noche** (`noche=AAAA-MM-DD`; cada celda enlaza aquí, con anterior y siguiente): noche cerrada;
  aparición, máximo y fin del núcleo con hora, altura y rumbo en palabras y grados (`rumboTexto`); la luna; las horas
  útiles y la línea de nubes del mes.
- Enlace «Sobre un objeto»: `/luz/alinear?astro=via&punto=lat,lon`.
- **Entradas**: en la ficha del spot, un enlace «La Vía Láctea aquí» (`?punto=…&spot=<id>`); en la vista Noche de
  `/luz`, un enlace bajo el selector.

### 029c — Poblaciones y calibración de la estimación (pipeline, sin interfaz)
- **Fuente** (pregunta 1): el *Nomenclátor Geográfico de Municipios y Entidades de Población* del IGN/CNIG (entidades
  con coordenadas ETRS89 y población del padrón del INE; CC BY 4.0, «© Instituto Geográfico Nacional»). Si su
  descarga no se puede automatizar en Actions o no trae población por entidad, `ES.zip` de GeoNames
  (`download.geonames.org/export/dump/`, CC BY 4.0), solo clase `P` con población > 0 y sin duplicados a menos de 1 km
  (se queda la de más población). El PR dice cuál se usó y por qué. INE solo (sin coordenadas) y OSM `place=*`
  (población escasa, ODbL) quedan descartados.
- Orden nueva `python -m rasante cielo-poblaciones` (`rasante/cielo/poblacion.py`): lee la fuente, se queda con los
  núcleos de **1 000 habitantes o más** (constante `POBLACION_MINIMA`) en península, Baleares, Canarias, Ceuta y
  Melilla, y escribe `cielo_poblaciones.json` con `escribir_json`: cabecera (`generado`, `fuente`, `licencia`,
  `atribucion`, `año del padrón`) y `modelo` con los parámetros de la fórmula (abajo), y `puntos` como
  `[lat, lon, poblacion]` con 3 decimales. Sin NaN.
- **Fórmula** (ley de Walker: el brillo que llega de una ciudad crece con su población y cae con la distancia a la
  2,5). Para un punto p:
  - `S = Σ Pᵢ · max(dᵢ, rᵢ)^−2,5`, sobre los núcleos a `dᵢ ≤ 150 km` (km, distancia de círculo máximo), con
    `rᵢ = max(1, √(Pᵢ / 15 000))` km, el radio de un casco de ~4 800 hab/km² (Madrid ≈ 15 km, 10 000 hab → 1 km):
    dentro de una ciudad no se divide por cero ni se dispara.
  - `R = K · S + F`: cuántas veces el brillo artificial supera al natural. `K` es la escala y `F` el **fondo** (la luz
    de los pueblos de menos de 1 000 habitantes y la lejana); es el suelo de la estimación. Los dos se calibran.
  - **≈ Bortle** por cortes de `R`, los de las zonas del atlas pasadas a Bortle con la misma tabla `PALETA` de
    `rasante/cielo/contaminacion.py`, para que spots y estimación hablen el mismo «≈ Bortle»: < 0,06 → 1;
    < 0,19 → 2; < 0,33 → 3; < 1 → 4; < 3 → 5; < 5,2 → 6; < 15,6 → 7; < 46,8 → 8; si no, 9 (el implementador
    comprueba los cortes con la leyenda del atlas). El nivel muy bien/bien/regular/mal sale de ahí con `nivelBortle`.
  - Parámetros en `modelo` del JSON (`exponente`, `km_max`, `hab_km2`, `k`, `fondo`, `cortes`): la web no copia
    constantes, las lee del fichero.
- **Calibración** (`--calibrar <spots.geojson>`): para los ~1 500 spots con `contaminacion.bortle` (atlas de Lorenz),
  busca en rejilla `log10 K` (pasos de 0,05) y `F` (0 a 0,3, pasos de 0,02) el par que maximiza el % de spots a
  ±1 clase (desempate: % exacto). Con exponente 2,5 fijo; solo si no se cumple la aceptación prueba 2,0–3,0 en pasos
  de 0,25 y el PR dice cuál queda. Escribe en el resumen del job: % exacto, % a ±1, % a 3 o más clases, matriz de
  confusión 9 × 9, % de nivel coincidente y, como comparación para la decisión del punto (029d), el mismo % usando el
  Bortle del spot más cercano a ≤ 15 km (dejando fuera el propio spot).
- **Aceptación de la calibración**: ±1 clase en **≥ 80 %** de los spots y error de 3 clases o más en **≤ 3 %**. Si no
  se cumple, el job falla y no publica (la página sigue con el spot a ≤ 15 km).
- `luz_cielo.yml` se reconvierte: descarga la fuente y `spots.geojson` de la release, genera y calibra, y con la
  entrada `publicar` sube `cielo_poblaciones.json` a la release `datos` (`publicar_release.sh`, solo si cambia, hash
  sin `generado`). `workflow_dispatch` y cron anual (15 de febrero, tras el padrón). Sin teselas ni caché de Lorenz.
- **Se borra** (lo que sobra de la 029a): `rasante/cielo/rejilla.py`, la orden `cielo-rejilla` de
  `rasante/__main__.py` y `tests/test_cielo_rejilla.py`. `rasante/cielo/contaminacion.py` se queda (spots).

### 029d — La estimación en la página (web)
- `src/features/vialactea/estimacion.ts` (puro): `bortleEstimado(doc, lat, lon)` con la fórmula y los parámetros del
  `modelo` del fichero. `datos.ts`: `cargarPoblaciones()` lee `cielo_poblaciones.json` (opcional, como lo era la
  rejilla).
- **De dónde sale el Bortle del punto**:
  - Si el punto es un spot del catálogo (`spot=<id>`, o a ≤ 200 m, `spotDe`): el `contaminacion.bortle` del spot
    (atlas), «≈ Bortle 2 (atlas de D. Lorenz, en este spot)».
  - **Cambiado tras la calibración (pregunta 3, decisión 0038)**: el spot a ≤ 15 km acierta nivel 88,0 % frente a 63,7 %
    de la estimación, así que manda su Bortle («del spot X, a N km»); la estimación solo si no hay spot a ≤ 15 km.
    El texto de abajo describe la propuesta original:
  - Si no: la estimación, aunque haya un spot a menos de 15 km: «≈ Bortle 4 (estimación propia a partir de la
    población cercana, no una medición)». Por qué: el Bortle de un spot describe ese sitio y a 5–15 km el cielo
    cambia más que el error de la estimación (un pueblo de 5 000 habitantes a 3 km sube dos clases); la estimación
    mira el punto elegido y no salta al cruzar un círculo de 15 km; y una sola fuente por punto se explica mejor. La
    comparación del job de la 029c lo comprueba (pregunta 3).
  - Sin `cielo_poblaciones.json`: lo de ahora (spot a ≤ 15 km, «del spot X a N km»; sin ninguno, «no sabemos cómo es
    el cielo aquí»).
- **Cúpula**: la regla de la 029b sobre `bortleEstimado` en los 15 puntos (rumbos × distancias), comparada con la
  estimación en el punto (también si el nivel sale del spot, para no mezclar fuentes en la comparación). Sin fichero,
  no hay cúpula.
- Textos: la línea de cielo dice siempre su origen (arriba). `/luz/metodo`: un párrafo con la fórmula en palabras
  («sumamos la luz de cada pueblo y ciudad de más de 1 000 habitantes según su población y su distancia, ley de
  Walker, calibrada con el atlas en los spots: acierta ±1 clase en el N % de ellos»), con el N del `modelo` si el job
  lo guarda. `/fuentes` (`lib/fuentes.ts`) y `docs/datos/fuentes.md`: la fuente de poblaciones con su licencia y
  atribución; la línea del atlas de Lorenz deja de anunciar la rejilla («solo el ≈ Bortle de cada spot»).
- **Se borra**: `src/features/vialactea/rejilla.ts`, `cargarRejilla`, `cielo_rejilla.json` en
  `scripts/descargar-datos.mjs` y en `next.config.ts` (se cambia por `cielo_poblaciones.json.gz`).

### Fuera de alcance
Catálogo nuevo de sitios nocturnos (fase 4); previsión de nubes por punto (ninguna llamada a Open-Meteo); encuadres,
focales, arco completo de la Vía Láctea o realidad aumentada; horizonte del relieve para puntos fuera del catálogo;
cambios en el selector de `/luz`, en la ficha general del spot o en `/luz/alinear`. Y desde la enmienda: cualquier
rejilla (del atlas, de VIIRS o precalculada de la estimación), corregir la estimación con los spots cercanos
(interpolación), luz de polígonos, puertos o aeropuertos, sombra del relieve sobre la cúpula, y el rediseño de
`/luz/via-lactea` (spec 031).

## Criterios de aceptación
### 029a (retirada)
- [x] Hecha y mergeada; se borra en la 029c.

### 029b
- [x] Test (puro, astronomía real): en Madrid, la noche de luna nueva de julio de 2027 es buena y la de luna llena,
      nada; ninguna noche de diciembre tiene minutos útiles; en las noches útiles el núcleo está a ≥ 10° y el sol a
      ≤ −18° en los extremos del tramo (±2 min).
- [x] Test: en un año, La Palma (Fuencaliente) tiene más noches buenas que Oviedo.
- [x] Test (rejilla sintética): Bortle 2 → muy bien, 3 → bien, 4 → regular, 6 → mal; una celda de Bortle 8 a 20 km
      al sur baja un nivel y la misma a 75 km no; un horizonte sintético de 25° al sur da «el relieve tapa el núcleo».
      (La 029d lo rehace con poblaciones sintéticas.)
- [x] Test: las ventanas salen ordenadas por fecha, con la frase del ejemplo y las horas de la noche central; 68 % en
      `clima.json` → «7 de cada 10».
- [x] Test: los 365 días de un punto se calculan en menos de 1 s.
- [x] E2E sin JavaScript (móvil y escritorio, con captura): el ejemplo de Fuencaliente muestra el nivel, las
      ventanas, el calendario con nubes por mes, y una celda lleva al detalle; el enlace a «Sobre un objeto» lleva
      `astro=via` y el punto.
- [x] E2E: la ficha de un spot y la vista Noche de `/luz` enlazan a la página; ningún otro cambio en el diff de la
      ficha ni del selector.
- [x] Sin llamadas a Open-Meteo en el diff (ni en servidor ni en navegador).
- [x] `make check` y la e2e en verde.

### 029c
- [x] Test sin red de la fórmula con poblaciones sintéticas: sin núcleos → Bortle 1 con `F = 0`; un punto dentro de
      una ciudad de 3 M → 9; Bortle no baja al acercarse a una ciudad ni al subir su población (monótono); con un
      núcleo a 151 km, igual que sin él.
- [x] Test sin red de la calibración: con spots sintéticos generados con `K` y `F` conocidos, recupera `log10 K` a
      ±0,1 y `F` a ±0,04.
- [x] Fichero de casos compartido `tests/fixtures/cielo_estimacion_casos.json` (poblaciones, `modelo` y puntos con
      su Bortle esperado) que pasan igual el test de Python y el de TypeScript de la 029d.
- [x] Test del esquema: `cielo_poblaciones.json` lleva `fuente`, `licencia`, `atribucion` y `modelo` completo, sin
      NaN, y con datos reales (en el job) pesa menos de 150 KB comprimido (el job lo comprueba).
- [x] En el diff: sin `rejilla.py`, sin la orden `cielo-rejilla`, sin su test; `luz_cielo.yml` sin teselas de Lorenz.
- [ ] En el resumen de una ejecución a mano (pendiente: la ejecuta el coordinador en Actions): ±1 clase en ≥ 80 % de los spots y 3 o más clases en ≤ 3 %, con la
      matriz y la comparación con el spot más cercano a ≤ 15 km. Si no se llega, el job falla sin publicar.
- [x] `make check` en verde.

### 029d
- [x] Test (puro): pasa los casos de `cielo_estimacion_casos.json`; con un `modelo` sintético, una ciudad que da
      ≈ Bortle 8 a 20 km al sur baja un nivel y la misma a 75 km no; un punto con `spot=<id>` usa el Bortle del spot
      aunque la estimación diga otro; un punto a 5 km de un spot usa la estimación; sin fichero, el spot a ≤ 15 km.
- [x] Test: estimación y cúpula de un punto en menos de 50 ms con 6 000 núcleos.
- [x] E2E sin JavaScript (con captura): un punto fuera del catálogo muestra «estimación propia a partir de la
      población cercana, no una medición»; el ejemplo de Fuencaliente (spot) muestra «atlas de D. Lorenz, en este
      spot».
- [x] En el diff: sin `rejilla.ts` ni `cielo_rejilla.json` en `src/`, `scripts/` y `next.config.ts`; `/fuentes` cita
      la fuente de poblaciones con su licencia; sin cambios en el selector de `/luz`, en la ficha ni en la spec 031.
- [x] `make check` y la e2e en verde.

## Datos
- **Contaminación de un punto**: estimación propia (029c), a partir de núcleos de población de 1 000 habitantes o
  más (IGN/CNIG o GeoNames, CC BY 4.0, redistribuibles con atribución). ~5 000 núcleos, decenas de KB; ni rejilla ni
  VIIRS (decisión 0038).
- **Contaminación de un spot**: atlas mundial del brillo artificial del cielo de D. Lorenz (2025, VIIRS), sin
  licencia publicada; solo su Bortle por spot en `spots.geojson`, como antes. Sirve también para calibrar.
- **Nubes**: `clima.json` (ERA5 2021-2025, rejilla de 0,5°, serie `noche` = al menos 3 h seguidas despejadas). Ya
  publicado; sin fuente nueva ni llamadas por punto.
- **Relieve y spots**: `horizonte` y `contaminacion` de `spots.geojson` (ya publicado).
- **Tamaño**: `cielo_poblaciones.json.gz` va a la función de `/luz/via-lactea` en `outputFileTracingIncludes` con
  `spots.geojson.gz` y `clima.json.gz`; la descarga del prebuild lo incluye (opcional). Página dinámica: ninguna
  página nueva en el build ni por ISR (decisión 0002).

## Preguntas abiertas (Pablo)
1. **Fuente de poblaciones**: IGN/CNIG (mejor dato, del padrón) si se puede descargar desde Actions; si no, GeoNames
   (descarga directa, población a veces antigua o vacía). Si no contestas, se implementa así.
2. **Si la calibración no llega** a ±1 clase en el 80 % de los spots: ¿se queda la página con el spot a ≤ 15 km
   (propuesta) o publicamos la estimación con el acierto real dicho en `/luz/metodo`?
3. **En el punto manda la estimación** y no el spot a ≤ 15 km (solo manda el spot si el punto es el spot). Si el job
   muestra que el spot cercano acierta 10 puntos más que la estimación, ¿lo cambiamos? Propuesta: sí, en una línea.
(Resueltas: la licencia del atlas, por la decisión 0038; los umbrales Bortle → nivel y de noche buena, como estaban.)

## Diseño
Hecho sin `diseno` (029b): titular con ✓/~/✗ como la 0030, calendario por meses con casillas de 7 columnas, mapa
Leaflet bajo el formulario. La 029d solo cambia textos de la línea de cielo y un párrafo de `/luz/metodo`: no
necesita `diseno`. El rediseño de la página es la spec 031 (otra sesión).

## Notas de implementación
- 029c: `rasante/cielo/poblacion.py` (lectura, filtro, fórmula, calibración), su orden en `rasante/__main__.py`,
  `luz_cielo.yml`, tests y el fichero de casos. Distancia: la de `rasante.cielo.astro` o haversine; sin dependencias
  nuevas. La fórmula en Python y en TypeScript debe ser la misma línea a línea; el fichero de casos lo vigila.
- 029d: `estimacion.ts`, `datos.ts`, `cielo.ts` (`cupula` recibe una función `bortleEn(lat, lon)` en vez de la
  rejilla), `page.tsx` (elegir el origen), `e2e/via-lactea.spec.ts`, `next.config.ts`, `scripts/descargar-datos.mjs`,
  `lib/fuentes.ts`, `/luz/metodo`. Si la 031 ya cambió `page.tsx`, `git pull` y adaptar solo el origen del Bortle.
- Orden: 029c primero (publica el fichero); 029d funciona sin él (fallback) y se puede hacer en paralelo.
