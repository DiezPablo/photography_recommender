# 028 — El catálogo: sitios de los mapas de fotógrafos y un generador de sitios para nocturna

Estado: aprobada por Pablo (11-12-2026); 028a-028e listas para implementar; 028a, 028b, 028c, 028d y 028e hechas (el CSV de 028a ya está importado en `rasante/recursos/sitios_mapas.csv`, 028a cerrada; queda la auditoría)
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
sitios añadidos entran **sin previsión** (decisión 0032): los nocturnos ahora y los de paisaje en 028e. En los
nocturnos no hay nada de meteo, ni ahora ni después: ni Open-Meteo, ni climatología, ni enlaces a otro spot «para
las nubes». Para saber cuándo se ve el núcleo desde el sitio, la ficha enlaza a «La Vía Láctea aquí» (spec 029,
`/luz/via-lactea`) con sus coordenadas.

## Filtro de necesidad
- Modo Luz (la noche va dentro, decisión 0032); una tarde, un finde, un viaje con noches sin luna.
- No choca con los no-objetivos: no calcula encuadres. «Sobre un objeto» ya existe (excepción 0027) y aquí solo
  se enlaza. Sin IA. Sin backend: Actions calcula y la release `datos` guarda.
- Lo que ya hay a medias: `luz.idoneidad.noche` (cielo + sur, spec 013), las zonas Starlight (`eventos.json`),
  «¿Dónde verlo?» (015), el acceso (023), las zonas protegidas de `dron.json` y «La Vía Láctea aquí» (029, el
  calendario de 12 meses para cualquier punto con `src/features/alinear/via.ts`). Se reutiliza todo: 028 no
  calcula la Vía Láctea por sitio ni crea ninguna nota nueva validada.
- Veredicto: **SPEC**, en cinco entregas (una por PR).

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
  noche**. Los de paisaje se quedan en el CSV hasta 028e.
- Web, lo mínimo para que no se rompa nada: la ficha `/luz/spot/<id>` de un sitio que no está en el informe se
  arma con `spots.geojson` y `lugares.json` (datos, acceso y mapa). **Sin «lo habitual»**: mezcla la
  climatología de nubes (ERA5) y en los nocturnos no se enseña nada de meteo. El ranking, `/plan` y `/buscar` no
  cambian, porque solo listan lo que tiene nota.
- `/fuentes`: una línea genérica, «Algunas localizaciones vienen de mapas colaborativos de fotógrafos», sin nombrar
  los mapas ni a sus autores. Va en `lib/fuentes.ts` y en `docs/datos/fuentes.md`.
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
- Cupo: como mucho **6 por provincia** y **300 en total** (aprobado por Pablo), para cubrir España. Las
  provincias sin candidatos que pasen los filtros se quedan con menos, y lo dice el log.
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
  - **ni «lo habitual», ni ningún enlace a otro spot para ver las nubes**, ni dato de meteo alguno (ni previsión
    ni climatología);
  - enlace **«La Vía Láctea aquí»** a `/luz/via-lactea` con las coordenadas y el nombre del sitio, con los
    parámetros de URL que fija la spec 029 (029b): mismos nombres y formato, sin inventar otros. Si al implementar
    028c la 029b aún no está en main, el enlace va a `/luz/via-lactea` sin parámetros y se completan cuando se
    fusione (lo anota el PR);
  - enlace a «Sobre un objeto»: `/luz/alinear?astro=via&punto=<lat>,<lon>&nombre=<nombre>`, con `&altura=` si OSM
    da `height`;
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

### 028e — Sitios de paisaje de los mapas (opción C, aprobada por Pablo)
~790 sitios de amanecer y atardecer sin marca de noche. Con previsión costarían ~5 200 llamadas más al día
(~6,6 por spot): no caben. Opción C: entran ya sin previsión (B) y se mide, sin publicar, cuáles entrarían en los
1 500 compitiendo con un extra (A). Descartadas: pagar Open-Meteo (0017) y prever una sola vez al día.
- **Entran sin previsión.** `sitios unir` añade también los sitios de `sitios_mapas.csv` sin marca de noche, con
  la misma regla de 1 km (si hay un spot cerca, no se añaden) y `prevision: false`. Llevan perfil de horizonte,
  contaminación lumínica y `luz.idoneidad` (spec 013), como cualquier spot.
- Ficha `/luz/spot/<id>` de un sitio de paisaje sin previsión: el bloque «Lo habitual» por mes que ya existe
  (idoneidad × climatología, spec 013), con «Sin previsión del tiempo». Sin «Hoy», sin «Previsión día a día» y
  **sin «Para las nubes, mira <spot cercano>»** ni ningún otro enlace a un spot para ver las nubes.
- No salen en el ranking del día, en `/plan`, en `/buscar` ni en `/luz/habitual/<mes>/<tipo>` (que lista desde
  el informe). Llevarlos a «lo habitual» sería otra spec.
- **Ensayo de A, sin publicar.** `python -m rasante spots --ensayo-mapas` repite la selección del descubrimiento
  con los sitios de paisaje como candidatos más, sumando a su `puntuacion` un extra («los eligió un fotógrafo»;
  constante `EXTRA_MAPAS`) con tres valores: 0,5, 1 y 2. No escribe `spots.geojson` ni sube nada: escribe
  `docs/datos/ensayo-mapas-AAAA-MM-DD.md` con, para cada valor, cuántos sitios de los mapas entrarían, cuántos
  spots saldrían, el reparto por provincia y las dos listas (nombre, provincia, puntuación). Se lanza a mano en
  `luz_descubrir.yml` (entrada `ensayo_mapas`) y `datos` sube el informe en un PR. Pablo decide con él; si elige
  A, es otra spec.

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
  - si el spot sale de la selección, el sitio vuelve a entrar;
  - en esta entrega, un sitio sin marca de noche no se añade.
- [ ] `planificar` no recibe ningún feature con `prevision: false` (test). En el log de la primera previsión
  después de publicar, el total de `resumen_bloques` no sube más de un 1 % respecto a la anterior (se anota en el PR).
- [ ] `lugares.json` valida con el esquema nuevo (`monumento`, `luz.prevision`, `luz.noche`).
- [ ] La ficha de un sitio sin previsión responde 200 con nombre, acceso y mapa, sin «Lo habitual», y el ranking
  de ese día no cambia (e2e con datos de prueba).
- [ ] `/fuentes` tiene la línea «Algunas localizaciones vienen de mapas colaborativos de fotógrafos» y ningún
  nombre de mapa ni de autor (e2e); la misma línea está en `docs/datos/fuentes.md` (diff).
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
- [ ] e2e: la ficha de un sitio nocturno sin previsión enseña «Noche en este sitio», la lista ✓/~/✗, el enlace
  «La Vía Láctea aquí» a `/luz/via-lactea` con las coordenadas del sitio (con los parámetros de la 029b si ya está
  en main) y el enlace a `/luz/alinear?astro=via&punto=…`, todo sin JS. No tiene «Hoy», «Previsión día a día»,
  «Lo habitual» ni ningún enlace a otro spot con el texto «nubes» (aunque haya uno con previsión a 5 km en los
  datos de prueba).
- [ ] e2e: seguir el enlace «La Vía Láctea aquí» de esa ficha responde 200 (y, con los parámetros de la 029b,
  la página muestra el punto del sitio).
- [ ] Test de `leerAlinear`: con `punto` y sin `altura`, `error` es null y el punto se conserva.
- [ ] `/luz/dia/0/astro`:
  - lista «Sitios para la noche (sin previsión)» con 10 filas ordenadas por nota fija;
  - con «Cerca de mí» a 50 km, las filas y los marcadores huecos son los mismos (e2e, como en 027b).
- [ ] Capturas a 390×844 y en escritorio de la ficha nocturna y de la lista, en `capturas/`.

028d
- [x] Test: un sitio dentro de un parque natural y de una ZEPA da un solo aviso, el del parque, con su nombre. Un
  sitio fuera de toda zona no da ninguno.
- [x] e2e: la ficha de un sitio nocturno en un espacio protegido lleva el texto «consulta las normas de acceso
  nocturno».

028e
- [x] Test de `sitios unir`: un sitio de paisaje a 1,2 km de cualquier spot se añade con `prevision: false`,
  `noche: false` y `luz.idoneidad`; a 800 m de un spot, no se añade.
- [x] `planificar` sigue sin recibir ningún feature con `prevision: false` (el test de 028a con un sitio de paisaje).
  En el log de la primera previsión después de publicar, `resumen_bloques` no sube más de un 1 % (se anota en el PR).
- [x] e2e: la ficha de un sitio de paisaje sin previsión enseña «Lo habitual» por mes y no tiene «Hoy»,
  «Previsión día a día» ni ningún enlace a otro spot con el texto «nubes» (aunque haya uno con previsión a 5 km en
  los datos de prueba). El ranking del día no cambia.
- [x] Test del ensayo: con candidatos sintéticos, `--ensayo-mapas` no escribe `spots.geojson`, el número de spots
  seleccionados sigue siendo el mismo y cada sitio de los mapas que entra saca exactamente un spot.
- [ ] `docs/datos/ensayo-mapas-AAAA-MM-DD.md` en el PR de `datos`, con las cifras y listas de los tres valores del
  extra.
- [ ] Auditoría después de publicar, en `docs/datos/`: sitios sin previsión por provincia y 0 pares a < 300 m
  entre sitios añadidos y spots.

## Auditoría
`datos` ejecuta `python -m rasante auditar` sobre el `lugares.json` publicado:
- antes de 028a (línea base);
- después de la primera publicación de 028a;
- después de la primera publicación de 028b;
- después de la primera publicación de 028e.

Compara los informes y los deja en `docs/datos/auditoria-AAAA-MM-DD.md`. Lo que mira:
- duplicados a < 300 m;
- nombres dudosos;
- sitios nocturnos por provincia;
- cielo urbano de los nocturnos;
- spots sin aparcamiento.

## Entregas (un PR cada una, en este orden)
1. **028a** — Importación, `sitios unir`, `prevision` sin los sitios añadidos, ficha mínima y línea en `/fuentes`.
2. **028c** — Nota fija y fichas de noche, con el enlace a «La Vía Láctea aquí». Va antes que el generador: con
   028a ya da servicio a los ~90 nocturnos de los mapas y a los spots marcados.
3. **028d** — Aviso de espacio protegido (pequeña).
4. **028b** — Generador (la más larga, porque depende de Commons en Actions).
5. **028e** — Sitios de paisaje sin previsión y ensayo de A.

## Datos
- **Mapas de Google My Maps** (cuatro mapas de terceros): solo coordenadas, nombre limpio y tipo (decisión
  0031). En `fuentes` de cada lugar: `{"fuente": "Mapas de fotógrafos", "ref": null, "licencia": "solo
  coordenadas y nombre"}`. En `/fuentes`, una línea genérica sin nombrar mapas ni autores (028a).
- OpenStreetMap (ODbL), Wikidata (CC0), Commons (solo recuento, sin guardar fotos de los generados que no sean
  los de su galería), atlas de Lorenz, DEM de Terrarium y AEMA (NatDA y Natura 2000): todos acreditados ya.
- Tamaño: unos +400 features en `spots.geojson` con 028a-028b y ~+790 con 028e (sin galería los de los mapas),
  y los mismos lugares en `lugares.json`: menos de +0,6 MB comprimido en total. Las fichas van por ISR.
  **Open-Meteo: 0 llamadas nuevas**, y en los nocturnos ningún dato de meteo, tampoco la climatología.
- Ética: ningún dato de especies. Las cuevas y minas no entran, y en un espacio protegido sale el aviso (028d).

## Preguntas abiertas para Pablo (resueltas el 11-12-2026)
1. ~~¿Una línea genérica en `/fuentes`?~~ **Sí**: «Algunas localizaciones vienen de mapas colaborativos de
   fotógrafos», sin nombrar mapas ni autores (028a).
2. ~~¿Cómo entran los ~790 sitios de paisaje?~~ **Opción C**: sin previsión ya y ensayo sin publicar de A (028e).
3. ~~¿Topes del generador?~~ **6 por provincia y 300 en total** (028b).
4. ~~¿«Lo habitual» en las fichas nocturnas?~~ **No**. Y tampoco «Para las nubes, mira <spot cercano>» en los
   sitios de paisaje sin previsión (028e).

Además, Pablo quitó la entrega 028f (la Vía Láctea calculada por sitio): la spec 029 ya está en main (PR #53) y
su página «La Vía Láctea aquí» (`/luz/via-lactea`) hace el calendario de 12 meses con `via.ts`. La ficha enlaza
a ella (028c).

## Diseño
No hay agente `diseno`. Se parte de 027d y no se crean tokens nuevos:
- «Noche en este sitio» es una `nota-tarjeta` más, con `Cifra` y el rótulo «Nota de noche (sin previsión)»; debajo,
  la lista `.porque`, los enlaces y el aviso de 028d en `--texto-2`.
- El marcador hueco del mapa: el mismo círculo, sin relleno y con borde de 2 px.
- La lista de la página Noche usa las filas del ranking, sin la hora.
- La ficha de paisaje sin previsión (028e) reutiliza el bloque «Lo habitual» tal cual.

## Notas de implementación
- Ficheros previsibles:
  - `rasante/sitios/` (nuevo: `mapas.py`, `noche.py`, `unir.py`, `cli.py`) y `rasante/recursos/sitios_mapas.csv`;
  - `rasante/prevision/cli.py` (filtro) y `rasante/notas/idoneidad.py`;
  - `rasante/lugares/{modelo,auditoria}.py` y `recursos/lugar.schema.json`;
  - `rasante/spots/cli.py` (`--ensayo-mapas`, 028e);
  - `.github/workflows/luz_sitios.yml` (nuevo) y `luz_descubrir.yml` (paso `sitios unir` y entrada
    `ensayo_mapas`);
  - `src/app/luz/spot/[id]/page.tsx`, `features/spots/componentes/{VistaDia,MapaSpots}.tsx`,
    `features/alinear/alinear.ts` y `lib/fuentes.ts`.
- Riesgos:
  - **La ficha de un spot que no está en `informe.json`**: hoy puede dar 404. Es lo primero de 028a.
  - `.github/scripts/mismos_spots.py` compara catálogos: los sitios añadidos no deben forzar una previsión nueva.
  - El KML de Google puede cambiar o desaparecer. Por eso se congela en el CSV y no se baja cada mes.
  - Los nombres de las carpetas de los cuatro mapas no se conocen todavía: la tabla se completa en 028a con la
    lista que dé el primer intento, y la revisa el PR.
  - Los parámetros de URL de `/luz/via-lactea` los fija la 029b: 028c los toma de su spec en main, no los define.
