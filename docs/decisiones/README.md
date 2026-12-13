# Decisiones

Un fichero por decisión: `NNNN-slug.md`, máximo ~20 líneas. Sustituye al antiguo `decisiones.md`
(archivado en `docs/archivo/`, no se lee salvo que se pida).

Plantilla:

```
# NNNN — Título
Fecha: AAAA-MM-DD · Estado: vigente | sustituida por NNNN
Contexto: por qué hubo que decidir (2-3 líneas).
Decisión: qué se decidió.
Consecuencias: qué implica y qué queda descartado.
```

Índice (una línea por decisión):

- [0001](0001-sin-backend-release-datos.md) — Sin backend: Actions calcula, la release `datos` guarda, Vercel sirve
- [0002](0002-limites-vercel.md) — Presupuesto de Vercel: 1 GB de build y 30 días de despliegues
- [0003](0003-notas-aditivas-explicables.md) — Notas aditivas con desglose
- [0004](0004-validacion-antes-de-pesos.md) — Pesos validados empíricamente; no ajustar dentro del ruido
- [0005](0005-astronomia-propia.md) — Astronomía propia (astral + Meeus), sin skyfield
- [0006](0006-catalogo-spots-espana.md) — Catálogo nacional de spots: Wikidata + OSM, popularidad con Commons
- [0007](0007-territorio-ine-vecinos.md) — Comunidad por código INE y descarte de países vecinos
- [0008](0008-horizonte-dem.md) — Orientación = horizonte real del terreno
- [0009](0009-limites-apis.md) — Respeto de límites de APIs gratuitas
- [0010](0010-rutas-fuentes-abiertas.md) — Rutas solo de fuentes abiertas (OSM, FEDME/IGN, Caminos Naturales)
- [0011](0011-fauna-gbif-sensibles.md) — Fauna con GBIF/OSM y sin ubicaciones exactas de especies sensibles
- [0012](0012-paisaje-y-fauna-separados.md) — Dos ámbitos: paisaje y cielo / fauna
- [0013](0013-no-planificador-de-toma.md) — No competir con PhotoPills; safaris fuera de España fuera
- [0014](0014-web-sin-js-y-offline.md) — Funciona sin JavaScript y sin cobertura
- [0015](0015-una-web-dos-catalogos.md) — Una web, dos catálogos que no se fusionan
- [0016](0016-lo-existente-es-un-mock.md) — La web anterior a 11-2026 es un mock
- [0017](0017-ebird-y-monetizacion.md) — Sin monetización; eBird, a fondo
- [0018](0018-repo-base.md) — La base es photography_recommender
- [0019](0019-rutas-aparcadas.md) — Rutas de senderismo, aparcadas (sustituida por 0023)
- [0020](0020-lugares-json.md) — `lugares.json`: un índice, dos catálogos, ids existentes
- [0021](0021-safaris-fuera.md) — Safaris del mundo, fuera de esta versión (sustituida por 0022)
- [0022](0022-safaris-descartados.md) — Safaris del mundo, descartados
- [0023](0023-rutas-solo-acceso.md) — De las rutas, solo el acceso a cada spot
- [0024](0024-cron-cada-hora.md) — Los workflows diarios, cada hora con ventana (GitHub retrasa los cron horas)
- [0025](0025-prevision-vencida.md) — Si la última previsión tiene 8 h, se calcula aunque no haya ventana
- [0026](0026-alinear-la-luna.md) — Un planificador mínimo: la luna llena sobre un objeto (modifica en parte la 0013)
- [0027](0027-via-lactea-sobre-un-objeto.md) — El núcleo de la Vía Láctea sobre un objeto (amplía la 0026)
- [0028](0028-coordinador-y-subagentes.md) — Un coordinador ligero y subagentes con el modelo justo
- [0029](0029-luz-por-momento.md) — `/luz` se lee por momento: Amanecer, Atardecer, Noche (proxy + cookie, sin JS)
- [0030](0030-factores-con-estado.md) — Cada factor de la nota lleva nombre, valor y estado ✓/~/✗ (amplía la 0003)
- [0031](0031-via-lactea-en-un-punto.md) — La Vía Láctea en cualquier punto: el cielo manda, las nubes solo como estadística (amplía la 0027)
- [0032](0032-sitios-sin-prevision.md) — Sitios sin previsión en Luz; la noche es una marca, no un modo (amplía la 0006)
- [0033](0033-rediseno-030.md) — Rediseño 030: Noche como sección de Luz, Fauna abre en lista, una escala para todo y tema rojo
- [0034](0034-comunidad-de-los-lugares-de-fauna.md) — La comunidad de un lugar de fauna es la del spot más cercano; su nivel, el cuartil del mes
- [0035](0035-push-no-gasta-cupo.md) — Un push a main no lanza previsión si la última es reciente; la web usa la fecha real y avisa si la previsión es vieja
- [0036](0036-navegacion-comun-y-cerca-de-mi.md) — Una navegación común para toda la web y «Cerca de mí» con cookie redondeada (modifica la 0033; modificada por la 0041)
- [0037](0037-un-solo-mapa.md) — Un solo mapa en toda la web: OpenStreetMap, sin el topográfico del IGN
- [0038](0038-cielo-estimado-por-poblacion.md) — El cielo de un punto cualquiera: estimación propia por población, sin rejilla del atlas ni VIIRS (cambia la fuente de la 0031)
- [0039](0039-poblaciones-geonames.md) — Poblaciones del cielo estimado: GeoNames y no el nomenclátor del IGN (spec 029c)
- [0040](0040-sin-guiones-automaticos-fuera-de-la-prosa.md) — Sin guiones automáticos fuera de la prosa; motivo llano en tarjetas y filas (spec 032b)
- [0041](0041-tu-zona-por-provincia-cerca-en-cabecera.md) — «Tu zona» solo por provincia; «Cerca de mí» solo en la cabecera (modifica la 0036, spec 032c)
