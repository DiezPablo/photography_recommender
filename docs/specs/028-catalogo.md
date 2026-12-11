# 028 — El catálogo: sitios de los mapas de fotógrafos y un generador de sitios para nocturna

Estado: propuesta (028a-028d listas para implementar; 028e espera a Pablo)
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

## Filtro de necesidad
- Modo Luz (la noche va dentro, decisión 0031); una tarde, un finde, un viaje con noches sin luna.
- No choca con los no-objetivos: no calcula encuadres. «Sobre un objeto» ya existe (excepción 0027) y aquí solo
  se enlaza. Sin IA. Sin backend: Actions calcula y la release `datos` guarda.
- Lo que ya hay a medias: `luz.idoneidad.noche` (cielo + sur, spec 013), las zonas Starlight (`eventos.json`),
  «¿Dónde verlo?» (015), el acceso (023) y las zonas protegidas de `dron.json`. Se reutiliza todo y no se crea
  ninguna nota nueva validada.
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
  noche**. Los de paisaje se quedan en el CSV hasta que se resuelva 028e.
- Web, lo mínimo para que no se rompa nada: la ficha `/luz/spot/<id>` de un sitio que no está en el informe se
  arma con `spots.geojson` y `lugares.json` (datos, acceso, mapa y «lo habitual»). El ranking, `/plan` y `/buscar`
  no cambian, porque solo listan lo que tiene nota.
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
  - la nota fija con «Sin previsión de nubes: es lo que da de sí el sitio» y la lista «Por qué esta nota» de
    027d con los tres factores;
  - si hay un spot con previsión a ≤ 25 km: «Para las nubes de esta noche, mira <spot> (a N km)», enlazado a su
    `#d0-astro`. No se copia su nota;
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
- [ ] e2e: la ficha de un sitio nocturno sin previsión enseña «Noche en este sitio», la lista ✓/~/✗, el enlace al
  spot con previsión más cercano (si lo hay a ≤ 25 km) y el de `/luz/alinear?astro=via&punto=…`, todo sin JS.
  No tiene «Hoy» ni «Previsión día a día».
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
3. **028d** — Aviso de espacio protegido (pequeña).
4. **028b** — Generador (la más larga, porque depende de Commons en Actions).
5. **028e** — Cuando Pablo responda.

## Datos
- **Mapas de Google My Maps** (cuatro mapas de terceros): solo coordenadas, nombre limpio y tipo (decisión
  0031). En `fuentes` de cada lugar: `{"fuente": "Mapas de fotógrafos", "ref": null, "licencia": "solo
  coordenadas y nombre"}`. ¿Una línea en `/fuentes`? Ver pregunta 1.
- OpenStreetMap (ODbL), Wikidata (CC0), Commons (solo recuento, sin guardar fotos de los generados que no sean
  los de su galería), atlas de Lorenz, DEM de Terrarium y AEMA (NatDA y Natura 2000): todos acreditados ya.
- Tamaño: unos +400 features en `spots.geojson` (sin galería los de los mapas) y +400 lugares en `lugares.json`:
  menos de +0,3 MB comprimido. Las fichas van por ISR. **Open-Meteo: 0 llamadas nuevas.**
- Ética: ningún dato de especies. Las cuevas y minas no entran, y en un espacio protegido sale el aviso (028d).

## Preguntas abiertas para Pablo
1. ¿Una línea genérica en `/fuentes` («Algunas localizaciones vienen de mapas colaborativos de fotógrafos»), sin
   nombrar los mapas ni a sus autores? Recomendación: **sí**, porque es honesto y no expone a nadie. No bloquea
   028a: si dice que sí, es una línea en `lib/fuentes.ts` y en `docs/datos/fuentes.md`.
2. ¿Cómo entran los ~790 sitios de paisaje de los mapas (028e)? Recomendación: **C**, es decir, sin previsión ya
   y con un ensayo de cuáles entrarían en los 1 500, para decidir con la lista delante.
3. ¿Topes del generador: 6 por provincia y 300 en total? Son los que se proponen: cubren las 50 provincias sin
   inflar el catálogo, y se pueden cambiar sin tocar nada más.

## Diseño
No hay agente `diseno`. Se parte de 027d y no se crean tokens nuevos:
- «Noche en este sitio» es una `nota-tarjeta` más, con `Cifra` y el rótulo «Nota de noche (sin previsión)»; debajo,
  la lista `.porque`, los enlaces y el aviso de 028d en `--texto-2`.
- El marcador hueco del mapa: el mismo círculo, sin relleno y con borde de 2 px.
- La lista de la página Noche usa las filas del ranking, sin la hora.

## Notas de implementación
- Ficheros previsibles:
  - `rasante/sitios/` (nuevo: `mapas.py`, `noche.py`, `unir.py`, `cli.py`) y `rasante/recursos/sitios_mapas.csv`;
  - `rasante/prevision/cli.py` (filtro) y `rasante/notas/idoneidad.py`;
  - `rasante/lugares/{modelo,auditoria}.py` y `recursos/lugar.schema.json`;
  - `.github/workflows/luz_sitios.yml` (nuevo) y `luz_descubrir.yml` (paso `sitios unir`);
  - `src/app/luz/spot/[id]/page.tsx`, `features/spots/componentes/{VistaDia,MapaSpots}.tsx` y
    `features/alinear/alinear.ts`.
- Riesgos:
  - **La ficha de un spot que no está en `informe.json`**: hoy puede dar 404. Es lo primero de 028a.
  - `.github/scripts/mismos_spots.py` compara catálogos: los sitios añadidos no deben forzar una previsión nueva.
  - El KML de Google puede cambiar o desaparecer. Por eso se congela en el CSV y no se baja cada mes.
  - Los nombres de las carpetas de los cuatro mapas no se conocen todavía: la tabla se completa en 028a con la
    lista que dé el primer intento, y la revisa el PR.
