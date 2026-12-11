# 028 — El catálogo: sitios de los mapas de fotógrafos y un generador de sitios para nocturna

Estado: propuesta (028a-028d y 028f listas para implementar; 028e espera a Pablo)
Modo: Luz (amanecer, atardecer y noche)
Situación del fotógrafo: una tarde · un finde · un viaje (noches sin luna)

## Problema
El catálogo de Luz son los ~1 500 spots del descubrimiento (Wikidata + OSM + popularidad en Commons, 0006 y 018).
Para la noche se queda corto: la popularidad en Commons premia lo que se fotografía de día y cerca de las
ciudades, así que faltan los sitios con primer plano nocturno (una ermita, un dolmen, un árbol solo) bajo cielo
oscuro. Cuatro mapas que mantienen fotógrafos españoles tienen 1 130 sitios únicos, ~880 que no están en el
catálogo y ~90 nocturnos. La visión dice que el catálogo es el activo: con esto, «esta noche no hay luna, ¿adónde
voy?» tiene respuesta cerca de casa.

Freno: el cupo de Open-Meteo está al límite (~9 900 de 10 000 llamadas diarias tras el PR #49). Por eso los
sitios nocturnos entran **sin previsión** (decisión 0031) y los de paisaje quedan como pregunta abierta (028e).
En los nocturnos no hay nada de meteo, ni ahora ni después: ni Open-Meteo, ni climatología, ni enlaces a otro
spot «para las nubes». En su lugar, lo que no cambia de un año a otro: **dónde y cuándo está el núcleo de la Vía
Láctea visto desde el sitio**, calculado para todas las noches del año (028f).

## Filtro de necesidad
- Modo Luz (la noche va dentro, decisión 0031); una tarde, un finde, un viaje con noches sin luna.
- No choca con los no-objetivos: no calcula encuadres. «Sobre un objeto» ya existe (excepción 0027) y aquí solo
  se enlaza. Sin IA. Sin backend: Actions calcula y la release `datos` guarda.
- Lo que ya hay a medias: `luz.idoneidad.noche` (cielo + sur, spec 013), las zonas Starlight (`eventos.json`),
  «¿Dónde verlo?» (015), el acceso (023) y las zonas protegidas de `dron.json`. Se reutiliza todo y no se crea
  ninguna nota nueva validada.
- La Vía Láctea ya se calcula, pero no por sitio: `cielo/astro.py` (`posicion_centro_galactico`, `calcular_noche`)
  la usa la previsión para la noche de hoy de cada spot; `eventos/cielo.py` (`via_lactea`) da la temporada solo
  para Madrid; `src/features/alinear/via.ts` (026) la calcula en la web para un objeto. 028f reutiliza el módulo
  de Python y no crea un cálculo nuevo.
- Veredicto: **SPEC**, en seis entregas (una por PR).

## Alcance

### Común a todo 028: cómo entran en el catálogo
- `spots.geojson` sigue siendo el único fichero de Luz. Además de los ≤ 1 500 del descubrimiento, lleva los
  **sitios añadidos**, con dos propiedades nuevas en todos los features:
  - `prevision` (bool): `false` en los sitios sin previsión;
  - `noche` (bool): la marca de noche.
  
  `lugares.json` lo refleja en `luz.prevision` y `luz.noche` (esquema en `recursos/lugar.schema.json`).
- `python -m rasante sitios unir` junta en `spots.geojson` los spots seleccionados, los de los mapas
  (`recursos/sitios_mapas.csv`) y los generados (`sitios_noche.json`, en la release). Para cada sitio:
  - si hay un spot seleccionado a menos de 1 km, ese spot gana la marca de noche (si el sitio la tenía) y el sitio
    no se añade;
  - si no, el sitio se añade con `prevision: false`, perfil de horizonte y contaminación lumínica.
  
  Se ejecuta al final de cada descubrimiento (`luz_descubrir.yml`) y de cada generación (`luz_sitios.yml`). Así,
  si un spot sale de los 1 500, su sitio vuelve a entrar como sitio propio y no se pierde.
- `prevision` solo pide los features con `prevision` distinto de `false`. Ni `acceso` ni `dron` ni `lugares`
  cambian: ya leen `spots.geojson` y los incluyen solos.
- Tipo: `lugar.schema.json` gana `monumento` (ermitas, castillos, ruinas, dólmenes, molinos). Lo nocturno no es un
  tipo sino la marca: un castillo puede ser monumento y nocturno.

### 028a — Importar los cuatro mapas
- `python -m rasante sitios mapas`: baja el KML de los cuatro mapas
  (`https://www.google.com/maps/d/kml?mid=<mid>&forcekml=1`), con los `mid` en una constante y su nombre corto:
  nocturna, RBG Escuela, colaborativo y ProcessingRAW. Escribe `rasante/recursos/sitios_mapas.csv` con las
  columnas `nombre, lat, lon, tipo, noche, mapas` (en `mapas`, los nombres cortos de los mapas donde sale). **Nada
  más**: ni descripciones, fotos, enlaces, autores ni el nombre de la carpeta.
- Solo `Point`. Fuera las rutas, los polígonos, las carpetas de parkings y «Servicios», los nombres que
  `NOMBRE_EXCLUIR` descarta y lo que caiga fuera de España (`vecinos.geojson`).
- Tipo según la carpeta, con una tabla `carpeta → tipo | fuera` en el código: costa → `costa`, río/cascada →
  `cascada` (o `agua` si el nombre dice río, embalse, lago o laguna), mirador, cumbre, monumento, bosque. Una
  carpeta que no esté en la tabla **para la importación** y se lista: no se adivina.
- Marca de noche: todo el mapa nocturno y la carpeta «Nocturnas» del colaborativo. Su tipo sale del elemento de
  OSM más cercano a ≤ 300 m, con las mismas clases que el generador (028b); si no hay ninguno, `otro`.
- Nombre limpio:
  - se quita «MP », el prefijo de provincia («Guadalajara - ») y la autoría entre paréntesis («(por …)»);
  - si el nombre solo describe (lo marca `NOMBRE_GENERICO` o no lleva ningún nombre propio después de la primera
    palabra, como «Árbol circumpolares pantano»), se usa el nombre del elemento de OSM con nombre más cercano a
    ≤ 300 m; si no hay, «Tipo · Localidad», con la localidad de OSM (`place=city|town|village|hamlet`) más
    cercana. Ejemplo: «Árbol · Valverde de los Arroyos».
- Repetidos: los puntos a menos de 300 m son el mismo. Queda el nombre no descriptivo más corto, el tipo del
  primer mapa por este orden (colaborativo, RBG, ProcessingRAW, nocturna) y la marca de noche si cualquiera la
  tenía.
- Se ejecuta en Actions (`luz_sitios.yml`, a mano, paso `mapas`), con el extracto PBF de OSM que ya usa `acceso`
  (sin Overpass). El CSV que sale se sube como artefacto y entra en el PR, para poder revisarlo en el diff. Con eso
  los nombres y los ids quedan fijos. Reimportar es volver a lanzarlo a mano.
- `sitios unir` (ver «Común») y el cambio en `prevision`. En esta entrega solo se añaden los sitios con **marca de
  noche**. Los de paisaje se quedan en el CSV hasta que se resuelva 028e.
- Web, lo mínimo para que no se rompa nada: la ficha `/luz/spot/<id>` de un sitio que no está en el informe se
  arma con `spots.geojson` y `lugares.json` (datos, acceso y mapa). **Sin «lo habitual»**: mezcla la
  climatología de nubes (ERA5) y en los nocturnos no se enseña nada de meteo. El ranking, `/plan` y `/buscar` no
  cambian, porque solo listan lo que tiene nota.
- `auditar` cuenta por provincia los sitios con marca de noche y sin previsión.

### 028b — Generador de sitios para nocturna
- `python -m rasante sitios noche` → `sitios_noche.json`, en Actions (`luz_sitios.yml`, mensual el día 12, después
  de `acceso` el día 10), con caché de Commons y corte por tiempo, como el descubrimiento.
- Candidatos (OSM del extracto PBF + Wikidata), un primer plano para la noche:
  - ermitas y capillas;
  - castillos y ruinas;
  - dólmenes y menhires;
  - faros y molinos;
  - árboles singulares (con nombre o monumento natural);
  - arcos de roca (`natural=arch`);
  - pueblos abandonados (`abandoned:place`);
  - miradores de estrellas (nombre «astronómico», «de estrellas», «celeste»);
  - puntos de las reservas y destinos Starlight (`recursos/starlight.csv`).
  
  Fuera lo que lleve `access=private|no`, las cuevas y las minas (son refugio de murciélagos).
- Filtros, de lo barato a lo caro (Commons solo para los que pasan):
  1. Bortle ≤ 4 en el atlas (`cielo.contaminacion`);
  2. sur despejado: `relieve_sur` ≤ 10°, porque el núcleo culmina a unos 20° (`terreno.horizonte`,
     `notas.idoneidad`);
  3. aparcamiento a ≤ 2 km (`acceso.calculo`).
- Orden: `log1p(fotos nocturnas de Commons a 500 m)` + 1 si está dentro de una zona Starlight. Una foto es
  nocturna si tiene una categoría de noche (night, Milky Way, star trails, noche, nocturna, astrophotography) o si
  la hora EXIF cae entre las 22:00 y las 05:00.
- Cupo: como mucho **6 por provincia** y **300 en total**, para cubrir España. Las provincias sin candidatos que
  pasen los filtros se quedan con menos, y lo dice el log.
- No se repite nada:
  - a menos de 300 m de un sitio de los mapas, gana el del mapa;
  - a menos de 1 km de un spot, el spot gana la marca de noche (como en «Común»).
- Si la popularidad nocturna se ha contado en menos del 98 % de los que pasan los filtros, deja `INCOMPLETO` y no
  publica (spec 018).

### 028c — Nota fija de noche y fichas de noche
- Pipeline, en `notas/idoneidad.py`. Todos los sitios con marca de noche, con previsión o sin ella, llevan
  `luz.nota_noche`:
  - la nota: `idoneidad_noche(sqm, sur)` menos el acceso (aparcamiento a ≤ 500 m: 0; a ≤ 2 km: −0,5; sin
    aparcamiento a ≤ 2 km: −1), con mínimo 0;
  - tres factores con nombre, valor y estado (decisión 0030):
    - **Cielo** («zona 3 · ≈ Bortle 4»);
    - **Horizonte sur** («4°»);
    - **Acceso** («aparcamiento a 350 m»: ✓ hasta 500 m, ~ hasta 2 km, ✗ sin aparcamiento).
  
  Es un criterio de orden, no una previsión ni una nota validada (0004). Va en `docs/modelos.md`.
- Ficha `/luz/spot/<id>` de un sitio con marca de noche, bloque **«Noche en este sitio»**:
  - la nota fija con «Sin previsión del tiempo: es lo que da de sí el sitio» y la lista «Por qué esta nota» de
    027d con los tres factores;
  - **ningún enlace a otro spot para ver las nubes** ni dato de meteo alguno (ni previsión ni climatología);
  - el calendario de la Vía Láctea del sitio llega en 028f, dentro de este mismo bloque;
  - enlaces a «La Vía Láctea aquí» (spec 029; ruta la que fije 029, y si 029 no está publicada el enlace no sale)
    y a «Sobre un objeto»: `/luz/alinear?astro=via&punto=<lat>,<lon>&nombre=<nombre>`, con `&altura=` si OSM da
    `height`.
  - `leerAlinear` deja de dar error si llega `punto` sin `altura`: el formulario sale relleno y pide la altura.
  
  En un sitio sin previsión, este bloque sustituye a «Hoy» y a «Previsión día a día». En un spot con previsión y
  marca de noche, va debajo de la previsión.
- `/luz/dia/<d>/astro` (Noche): bajo el ranking, **«Sitios para la noche (sin previsión)»**, los 10 con mejor nota
  fija. Respeta «Cerca de mí» (027b) con los mismos `data-spot`. En el mapa, como marcador hueco, distinto del de
  los spots con nota del día.

### 028d — Aviso de espacio protegido
- En el bloque «Noche en este sitio», si el sitio está en un espacio protegido o de la Red Natura 2000, se añade:
  «Está en <nombre> (<figura>): consulta las normas de acceso nocturno». El dato sale de las zonas que `dron.json`
  ya calcula para cada feature de `spots.geojson` (AEMA: NatDA y Natura 2000), sin fuente nueva.
- Un solo aviso por sitio: el de la figura más restrictiva (parque nacional > espacio protegido > Natura 2000),
  con el nombre de la zona.

### 028f — La Vía Láctea desde cada sitio nocturno, todas las noches del año
Lo que sustituye a la meteo en los sitios nocturnos: cálculo astronómico determinista, sin red, en Actions.

**Una sola definición de ventana** (la de `calcular_noche`, que ya usa la previsión): en una noche, los minutos en
que se cumplen a la vez
- noche astronómica (sol por debajo de −18°);
- núcleo a ≥ max(10°, relieve en su azimut + 2°) (`ALTURA_MIN_VIA_LACTEA` y el perfil de horizonte del sitio,
  `terreno.horizonte`);
- luna bajo el horizonte o tras el relieve (lo mismo que `vl_horas_sin_luna`).

La **ventana** es el tramo más largo; los **minutos** son la suma de todos los tramos.

Pipeline, en `rasante/cielo/astro.py` (sin módulo astronómico nuevo):
- `_altaz(ra, dec, lat, lon, t)`: sale de `posicion_centro_galactico`, que pasa a usarla sin cambiar su resultado.
- `ventana_via(lat, lon, dia, tz, horizonte=None)` → minutos, inicio y fin de la ventana, y posición del núcleo
  (azimut, altura) al inicio, en su altura máxima dentro de la ventana (con la hora) y al final. `None` si no hay
  ventana. Muestrea cada `PASO_MIN` y calcula la luna solo en las muestras con noche y núcleo arriba (es lo caro).
- `arco_galactico(lat, lon, t)` → orientación de la banda en ese instante, con el polo norte galáctico (J2000:
  AR 192,85948°, dec +27,12825°):
  - **pies del arco**: los dos azimuts donde el plano galáctico corta el horizonte, az(polo) ± 90°; se publica el
    que cae en [0°, 180°) y el otro es ese + 180°;
  - **cumbre del arco**: altura máxima de la banda, 90° − |alt(polo)|.
  
  Se calcula en el momento de altura máxima del núcleo.

Orden: `python -m rasante sitios via` → `via_sitios.json` (release `datos`).
- Entran todos los features de `spots.geojson` con `noche: true`, tengan previsión o no, cada uno con su perfil
  de horizonte.
- Periodo: 12 meses enteros desde el día 1 del mes en que se calcula (365 o 366 noches). La noche `n` es la que
  empieza la tarde de `desde + n` días.
- Formato compacto, todo enteros salvo `d`:

  ```json
  {"desde": "2027-01-01", "noches": 365, "altura_min": 10,
   "sitios": {"<id>": {"d": "0000…05bcc9…", "m": [[n, ini, fin, az_ini, alt_ini, t_max, az_max, alt_max,
                                                  az_fin, alt_fin, arco_az, arco_alt], …]}}}
  ```
  - `d`: un carácter por noche, los minutos ÷ 15 redondeados, en base 36 (`0` sin ventana, `z` 8 h 45 o más).
    Es el calendario.
  - `m`: cuatro tramos por mes (días 1-7, 8-14, 15-21 y 22-fin). De cada tramo, la noche con más minutos (si
    empatan, la primera), solo si tiene alguno. Así la mejor noche de cada mes siempre tiene su geometría. Horas en
    minutos desde las 12:00 locales del día de la noche (21:30 → 570; 03:10 → 910). Ángulos en grados enteros.
    Sin ventana en todo el año: `"m": []`.
  - Se escribe con `escribir_json`; ningún `null` dentro de `m`.
- Incremental: reutiliza del `via_sitios.json` anterior las entradas con el mismo `desde`, el mismo id y las mismas
  coordenadas (5 decimales); calcula el resto y quita los que han perdido la marca.
- Workflows:
  - en `luz_sitios.yml`, después de `sitios unir` (mensual: cambia `desde` y se recalcula todo);
  - en `luz_descubrir.yml`, después de `sitios unir` (mismo mes: solo los spots que ganan la marca).
  
  El log dice cuántos sitios calcula, cuántos reutiliza y cuánto tarda.

Web: en el bloque «Noche en este sitio» (028c), con previsión o sin ella, la sección **«La Vía Láctea desde
aquí»**, sin JS:
- calendario de los 12 meses: una fila por mes y una celda por noche, con cuatro tonos según los minutos (0,
  < 1 h, 1-3 h, ≥ 3 h) y la mejor noche de cada mes marcada;
- para cada mes con alguna ventana, su mejor noche: «Sáb 3 jul · 23:45-04:05 (4 h 20) · núcleo: empieza al SE (155°,
  18°) → más alto al S (180°, 21°) a la 01:10 → acaba al SO (220°, 10°) · arco de NNE a SSO, cumbre a 61°»;
- los meses seguidos sin ventana van en una línea: «De noviembre a enero el núcleo no se ve de noche desde aquí»;
- una línea fija: «Calculado para este sitio con su relieve: noche cerrada, núcleo a más de 10° y sin luna. No
  dice nada del tiempo.»;
- si el sitio no está en `via_sitios.json`, la sección no sale y la ficha responde igual.

**Frontera con la spec 029** («La Vía Láctea aquí»: calendario para cualquier punto y rejilla de contaminación
lumínica; la escribe otra sesión y aún no existe):
- 028f no crea ruta ni página: solo precalcula para los sitios con marca de noche y lo enseña en su ficha.
- El cálculo es uno, el de `cielo/astro.py` (`ventana_via`, `arco_galactico`). Si 029 calcula en el pipeline (por
  punto o en rejilla), usa esas funciones y el formato `d`/`m`. Si calcula en la web, usa `via.ts` con la misma
  definición de ventana. Para un sitio del catálogo, lee `via_sitios.json` en vez de recalcular.
- Umbral de altura: la previsión y 028f usan 10° (`ALTURA_MIN_VIA_LACTEA`); `via.ts` usa 8°
  (`ALTURA_MINIMA_NUCLEO`, para alinear con un objeto). Si 029 quiere otro umbral para el calendario, se cambia la
  constante de Python y `altura_min` del fichero, no se crea una tercera.
- La rejilla de contaminación lumínica es solo de 029; 028 sigue con el atlas (`cielo.contaminacion`).
- Si 029 llega antes que 028f, 028f se adapta a lo que 029 haya publicado y solo añade el precálculo por sitio y
  la orientación (pies y cumbre del arco).

### 028e — Sitios de paisaje de los mapas (espera a Pablo, pregunta 2)
~790 sitios de amanecer y atardecer sin marca de noche, que necesitarían previsión. Cada spot cuesta ~6,6 llamadas
al día (≈ 9 900 / 1 500), así que añadirlos tal cual pide ~5 200 llamadas más: no caben. Opciones:
- **A. Compiten por los 1 500.** Entran como candidatos del descubrimiento con un extra de puntuación («los eligió
  un fotógrafo»); se caen los spots descubiertos más flojos y el cupo no cambia.
  - A favor: más calidad con el mismo gasto.
  - En contra: cambian ids y fichas (como en cada descubrimiento) y el extra hay que calibrarlo.
- **B. Entran sin previsión** (`prevision: false`), con «lo habitual» por mes (idoneidad × clima) y «Para las nubes,
  mira <spot cercano>».
  - A favor: coste cero, y están ya.
  - En contra: no salen en el ranking del día.
- **C (recomendada): B ya y A medido.** Entran todos como en B. El descubrimiento hace un ensayo (sin publicar)
  con el extra de A y escribe en `docs/datos/` cuántos y cuáles entrarían y saldrían. Pablo decide con esa lista.
- Descartadas: pagar Open-Meteo (0017) y prever una sola vez al día (empeora los 1 500).

## Criterios de aceptación
028a
- [ ] Tests con un KML de prueba pequeño, escrito a mano (no los mapas reales):
  - solo puntos; fuera rutas, parkings y «Servicios»;
  - una carpeta sin mapear para la importación con su nombre en el error;
  - los tres casos de limpieza («MP …», «Guadalajara - …», «(por …)»);
  - «Árbol circumpolares pantano» toma el nombre de OSM o «Árbol · <localidad>»;
  - fusión a < 300 m con la marca de noche heredada;
  - el CSV no tiene más columnas que `nombre, lat, lon, tipo, noche, mapas`.
- [ ] `recursos/sitios_mapas.csv` en el diff: entre 1 050 y 1 200 filas (el análisis da 1 130) y ~90 con
  `noche`. Ninguna URL ni nombre de autor (test: ninguna celda con `http`, `@` ni «(por»).
- [ ] Tests de `sitios unir`:
  - un sitio a 800 m de un spot solo le pone la marca de noche;
  - a 1,2 km se añade con `prevision: false`;
  - si el spot sale de la selección, el sitio vuelve a entrar.
- [ ] `planificar` no recibe ningún feature con `prevision: false` (test). En el log de la primera previsión
  después de publicar, el total de `resumen_bloques` no sube más de un 1 % respecto a la anterior (se anota en el PR).
- [ ] `lugares.json` valida con el esquema nuevo (`monumento`, `luz.prevision`, `luz.noche`).
- [ ] La ficha de un sitio sin previsión responde 200 con nombre, acceso y mapa, y el ranking de ese día no
  cambia (e2e con datos de prueba).
- [ ] Auditoría antes y después en `docs/datos/` (la ejecuta `datos`, ver «Auditoría»):
  - 0 pares a < 300 m entre sitios añadidos y spots;
  - ningún nombre de la lista de dudosos que venga de los mapas;
  - recuento de sitios con marca de noche por provincia.

028b
- [ ] Tests con candidatos sintéticos:
  - cada filtro descarta lo suyo (Bortle 5, sur a 12°, aparcamiento a 2,5 km, `access=private`, una cueva);
  - el orden por fotos nocturnas y Starlight;
  - el tope de 6 por provincia y 300 en total;
  - sin repetidos frente a mapas (300 m) y spots (1 km).
- [ ] Test: la foto de las 23:40 y la de la categoría «Milky Way» cuentan como nocturnas; la de las 12:00 sin
  categoría, no.
- [ ] Con la popularidad nocturna a medias no se publica nada (test y paso del workflow, como en 018).
- [ ] Primera publicación en Actions:
  - ≥ 40 provincias con al menos un sitio nocturno (mapas + generador + spots marcados);
  - ninguno con Bortle > 4 entre los generados;
  - auditoría de después en `docs/datos/`.

028c
- [ ] Test de la nota fija: misma `idoneidad_noche` y la resta de acceso en los tres casos. Los tres factores
  llevan nombre, valor y estado, y un sitio sin aparcamiento tiene Acceso ✗.
- [ ] `docs/modelos.md` recoge la nota fija de noche y dice que no es una previsión.
- [ ] e2e: la ficha de un sitio nocturno sin previsión enseña «Noche en este sitio», la lista ✓/~/✗ y el enlace
  a `/luz/alinear?astro=via&punto=…`, todo sin JS. No tiene «Hoy», «Previsión día a día», «Lo habitual» ni
  ningún enlace a otro spot con el texto «nubes» (aunque haya uno con previsión a 5 km en los datos de prueba).
- [ ] Test de `leerAlinear`: con `punto` y sin `altura`, `error` es null y el punto se conserva.
- [ ] El enlace a «La Vía Láctea aquí» sale solo si existe su ruta (test con y sin ella).
- [ ] `/luz/dia/0/astro`:
  - lista «Sitios para la noche (sin previsión)» con 10 filas ordenadas por nota fija;
  - con «Cerca de mí» a 50 km, las filas y los marcadores huecos son los mismos (e2e, como en 027b).
- [ ] Capturas a 390×844 y en escritorio de la ficha nocturna y de la lista, en `capturas/`.

028d
- [ ] Test: un sitio dentro de un parque natural y de una ZEPA da un solo aviso, el del parque, con su nombre. Un
  sitio fuera de toda zona no da ninguno.
- [ ] e2e: la ficha de un sitio nocturno en un espacio protegido lleva el texto «consulta las normas de acceso
  nocturno».

028f
- [ ] Tests contra efemérides conocidas (sin red), en Madrid (40,42, −3,70):
  - sin relieve, las 31 noches de diciembre de 2027 dan 0 minutos (el núcleo está junto al sol);
  - la noche de luna nueva de julio de 2027 (según `fases_luna`): ventana de 3 h o más; altura máxima
    20,6° ± 0,5° (90 − 40,42 − 29,0, núcleo en Sagitario) con azimut 180° ± 2°; azimut al inicio entre 120° y
    180° y al final entre 180° y 250°;
  - la misma noche con un relieve sintético de 25° entre los azimuts 90° y 270°: 0 minutos;
  - la noche de luna llena de julio de 2027: 0 minutos.
- [ ] Test de coherencia con la previsión: en 3 sitios y 30 noches repartidas por el año, los minutos de
  `ventana_via` coinciden con `round(calcular_noche(...).vl_horas_sin_luna × 60)`.
- [ ] Test de coherencia con la web: `posicion_centro_galactico` frente a `posicionNucleo` de `via.ts` en 5
  instantes (los valores de `via.ts` se copian al test): diferencia ≤ 0,3° en altura y en azimut.
- [ ] Test del arco: en los dos pies (`arco_az` y `arco_az` + 180°) el plano galáctico está a 0° ± 0,5° de altura,
  y la altura máxima del núcleo nunca pasa de `arco_alt`.
- [ ] Tests del formato: `d` tiene tantos caracteres como `noches`, todos en `[0-9a-z]`; `m` tiene 48 filas como
  mucho y cada una es la mejor noche de su tramo; horas entre 0 y 1440. Un sitio sin ventana en todo el año da
  `"m": []` y el fichero sale de `escribir_json` sin NaN ni `null` en `m`.
- [ ] Test incremental: una segunda pasada con el mismo `desde` no recalcula nada (contador), un sitio movido 1 km
  se recalcula y uno que pierde la marca desaparece.
- [ ] Tamaño: test con 5 sitios de España (Picos de Europa, Gredos, Sierra Nevada, Monfragüe y La Palma) que da
  ≤ 1 KB comprimido (gzip) por sitio. Primer cálculo en Actions: `via_sitios.json` ≤ 500 KB comprimido y menos de
  30 min. Las tres cifras se anotan en el PR.
- [ ] e2e con datos de prueba, sin JS:
  - la ficha de un sitio nocturno enseña «La Vía Láctea desde aquí» con 12 filas de mes y la mejor noche de julio
    con su ventana, los tres azimuts y el arco;
  - un sitio que no está en `via_sitios.json` responde 200 y no tiene la sección.
- [ ] Capturas a 390×844 y en escritorio del calendario, en `capturas/`.

## Auditoría
`datos` ejecuta `python -m rasante auditar` sobre el `lugares.json` publicado:
- antes de 028a (línea base);
- después de la primera publicación de 028a;
- después de la primera publicación de 028b.

Compara los informes y los deja en `docs/datos/auditoria-AAAA-MM-DD.md`. Lo que mira:
- duplicados a < 300 m;
- nombres dudosos;
- sitios nocturnos por provincia;
- cielo urbano de los nocturnos;
- spots sin aparcamiento.

## Entregas (un PR cada una, en este orden)
1. **028a** — Importación, `sitios unir`, `prevision` sin los sitios añadidos y ficha mínima.
2. **028c** — Nota fija y fichas de noche. Va antes que el generador: con 028a ya da servicio a los ~90 nocturnos
   de los mapas y a los spots marcados.
3. **028f** — La Vía Láctea desde cada sitio nocturno. Necesita el bloque de 028c. Los sitios que traiga después
   028b entran solos, porque lee la marca de noche.
4. **028d** — Aviso de espacio protegido (pequeña).
5. **028b** — Generador (la más larga, porque depende de Commons en Actions).
6. **028e** — Cuando Pablo responda.

## Datos
- **Mapas de Google My Maps** (cuatro mapas de terceros): solo coordenadas, nombre limpio y tipo (decisión
  0031). En `fuentes` de cada lugar: `{"fuente": "Mapas de fotógrafos", "ref": null, "licencia": "solo
  coordenadas y nombre"}`. ¿Una línea en `/fuentes`? Ver pregunta 1.
- OpenStreetMap (ODbL), Wikidata (CC0), Commons (solo recuento, sin guardar fotos de los generados que no sean
  los de su galería), atlas de Lorenz, DEM de Terrarium y AEMA (NatDA y Natura 2000): todos acreditados ya.
- Tamaño: unos +400 features en `spots.geojson` (sin galería los de los mapas) y +400 lugares en `lugares.json`:
  menos de +0,3 MB comprimido. Las fichas van por ISR. **Open-Meteo: 0 llamadas nuevas**, y en los nocturnos
  ningún dato de meteo, tampoco la climatología.
- `via_sitios.json` (028f): cálculo propio, sin fuente externa ni red. ~2,5 KB por sitio sin comprimir y ≤ 1 KB
  comprimido; con ~500 sitios nocturnos, ≤ 500 KB comprimido. Solo lo lee la función de `/luz/spot/[id]`
  (`outputFileTracingIncludes`).
- Ética: ningún dato de especies. Las cuevas y minas no entran, y en un espacio protegido sale el aviso (028d).

## Preguntas abiertas para Pablo
1. ¿Una línea genérica en `/fuentes` («Algunas localizaciones vienen de mapas colaborativos de fotógrafos»), sin
   nombrar los mapas ni a sus autores? Recomendación: **sí**, porque es honesto y no expone a nadie. No bloquea
   028a: si dice que sí, es una línea en `lib/fuentes.ts` y en `docs/datos/fuentes.md`.
2. ¿Cómo entran los ~790 sitios de paisaje de los mapas (028e)? Recomendación: **C**, es decir, sin previsión ya
   y con un ensayo de cuáles entrarían en los 1 500, para decidir con la lista delante.
3. ¿Topes del generador: 6 por provincia y 300 en total? Son los que se proponen: cubren las 50 provincias sin
   inflar el catálogo, y se pueden cambiar sin tocar nada más.
4. «Ni nada parecido» a la meteo: se ha leído como que en las fichas nocturnas tampoco sale «lo habitual», que
   mezcla la climatología de nubes (ERA5). ¿Es así? Recomendación: **sí**, porque la ficha nocturna queda limpia
   (nota fija + Vía Láctea). No bloquea: si Pablo quiere la climatología, es volver a enseñar un bloque que ya
   existe.

## Diseño
No hay agente `diseno`. Se parte de 027d y no se crean tokens nuevos:
- «Noche en este sitio» es una `nota-tarjeta` más, con `Cifra` y el rótulo «Nota de noche (sin previsión)»; debajo,
  la lista `.porque`, los enlaces y el aviso de 028d en `--texto-2`.
- El marcador hueco del mapa: el mismo círculo, sin relleno y con borde de 2 px.
- La lista de la página Noche usa las filas del ranking, sin la hora.
- «La Vía Láctea desde aquí» (028f): el calendario es una rejilla de 12 × 31 celdas cuadradas (unos 9 px en
  móvil, de modo que una fila cabe en 390 px) con cuatro opacidades del color de acento que ya existe, y la mejor
  noche con borde. Debajo, una línea por mes en `--texto-2`. Rumbos en letras (SE, SSO) con los grados entre
  paréntesis. Es el único componente visual nuevo de 028; las capturas de 028f lo dejan a revisión de Pablo.

## Notas de implementación
- Ficheros previsibles:
  - `rasante/sitios/` (nuevo: `mapas.py`, `noche.py`, `unir.py`, `cli.py`) y `rasante/recursos/sitios_mapas.csv`;
  - `rasante/prevision/cli.py` (filtro) y `rasante/notas/idoneidad.py`;
  - `rasante/lugares/{modelo,auditoria}.py` y `recursos/lugar.schema.json`;
  - `.github/workflows/luz_sitios.yml` (nuevo) y `luz_descubrir.yml` (paso `sitios unir`);
  - `src/app/luz/spot/[id]/page.tsx`, `features/spots/componentes/{VistaDia,MapaSpots}.tsx` y
    `features/alinear/alinear.ts`;
  - 028f: `rasante/cielo/astro.py` (`_altaz`, `ventana_via`, `arco_galactico`), `rasante/sitios/via.py`,
    `features/spots/componentes/ViaDesdeAqui.tsx` (nuevo), su lector con `leerDatos` y `next.config`
    (`outputFileTracingIncludes` de `/luz/spot/[id]`).
- Riesgos:
  - **La ficha de un spot que no está en `informe.json`**: hoy puede dar 404. Es lo primero de 028a.
  - `.github/scripts/mismos_spots.py` compara catálogos: los sitios añadidos no deben forzar una previsión nueva.
  - El KML de Google puede cambiar o desaparecer. Por eso se congela en el CSV y no se baja cada mes.
  - Los nombres de las carpetas de los cuatro mapas no se conocen todavía: la tabla se completa en 028a con la
    lista que dé el primer intento, y la revisa el PR.
  - 028f: la luna de `astral` es lenta. Con ~500 sitios × 365 noches hay que calcularla solo donde el núcleo ya
    está arriba de noche. Si el tamaño pasa de 1 KB por sitio, se pasa a dos tramos por mes en `m` (días 1-15 y
    16-fin) antes que quitar campos.
  - 028f y 029 se escriben a la vez: quien llegue segundo lee la «Frontera con la spec 029» y la cumple.
