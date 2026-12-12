# rasante/ — pipeline de datos (Python)

Una orden por subpaquete: `python -m rasante <orden>` (`--help` para verlas).

- `comun`: caché `CacheJson` (no cambies su formato), sesión HTTP, `escribir_json` sin NaN, `id_spot`,
  `territorio` (CCAA siempre con `territorio.ccaa_de`, por código INE de provincia).
- `cielo` (astro, contaminación lumínica), `terreno` (DEM, horizonte), `notas` (modelos con desglose; ver
  `docs/modelos.md`).
- `prevision`: Open-Meteo (+ Marine en costa) → `informe.json`; con presupuesto de 4500 llamadas/hora natural (`LLAMADAS_POR_HORA`: duerme a la hora siguiente de forma proactiva; `espera_limite` queda para el 429 real). `spots`: Commons + Wikidata + OSM →
  `spots.geojson`. `eventos`: luna, meteoros, Vía Láctea, eclipses, auroras, Starlight y
  `recursos/eventos_naturaleza.csv` → `eventos.json`. Los fenómenos de fauna con varios lugares
  (`recursos/fenomenos_fauna.csv`, spec 014) reúnen los eventos cuyo id empieza por el suyo (`berrea-…`). Los
  eventos de fauna son la única lista de fenómenos (con `especie`, `dormidero` y `fuentes` opcionales).
- `notas/idoneidad.py`: lo que da de sí un spot sin el tiempo (relieve hacia el sol de cada mes, cielo), con los
  factores de la previsión; va en `lugares.json` (`luz.idoneidad`, spec 013).
- `lugares`: índice común de spots y lugares de fauna → `lugares.json` (contrato en
  `recursos/lugar.schema.json`; lee también `fauna_lugares.json` y `fauna_natura.json`).
- `auditar` (`lugares/auditoria.py`): informe de cobertura, vacíos y duplicados de `lugares.json` →
  `docs/datos/auditoria-AAAA-MM-DD.md`. Pásalo antes y después de tocar el catálogo.
- `sitios` (spec 028): `sitios mapas` importa los mapas de fotógrafos a `recursos/sitios_mapas.csv` (solo coordenadas, nombre y tipo; `mid` en `MAPAS`; `luz_sitios.yml`, a mano), `sitios noche` genera sitios para nocturna (028b; `luz_sitios.yml`, mensual el día 12, → `sitios_noche.json`) y `sitios unir` los junta en `spots.geojson` con `prevision: false` (la previsión los ignora).
- `acceso` (spec 023): aparcamiento más cercano de OSM (extracto PBF; `pip install -e ".[osm]"`) → `acceso.json`.
- `clima` (ERA5 por mes), `dron` (ENAIRE + AEMA), `verificacion` (METAR; informe interno, no sale en la web desde la spec 022: `verificacion.json` de la release,
  con el marcador de aciertos de 30 días en su clave `marcador`), `validacion` (ERA5 + Commons +
  METAR).
- `fauna`: el modo Fauna entero, con sus propias órdenes (`python -m rasante fauna …`; ver `fauna/CLAUDE.md`).
- No están aquí: rutas y logística (aparcadas, backlog «Después»).

Reglas:
- Antes de cambiar pesos de `notas/`, mira el informe de validación (workflow `luz_validar.yml`); no ajustes
  más allá del ruido (decisión 0004).
- Respeta los límites de las APIs: caché en `cache/`, `Retry-After` y `maxlag` en Commons, User-Agent
  descriptivo, espejos de Overpass. El descubrimiento real corre en GitHub Actions (desde el contenedor, 429).
- Bbox con negativos: `--bbox=-4.30,40.60,-3.55,41.10` (con `=`). Puntos en países vecinos se descartan con
  `recursos/vecinos.geojson`.
- Tests: pytest sin red con respuestas reales grabadas en `tests/fixtures` (no las leas enteras).

Workflows: `luz_datos.yml` (previsión, 2 veces al día, en las ventanas de 5-7 y 12-16 h: cron cada hora con el
paso `cuando`, decisión 0024, y fuera de ventana si la última tiene 8 h (16 h entre las 21:00 y las 05:00), decisión 0025; la primera vez siembra `spots.geojson`, `clima.json`,
`dron.json` y `verificacion.json` desde la release del repo anterior con `.github/scripts/sembrar.sh`),
`luz_descubrir.yml` (mensual; solo publica cuando la popularidad de Commons está contada en casi todos los
candidatos, spec 018; spots + dron), `luz_clima.yml` (solo a mano), `luz_validar.yml`.

Publicación: los datos no van en git. Se suben a la release `datos` (`.github/scripts/publicar_release.sh`) y
solo se hace commit de `public/datos/version.json`, que redespliega Vercel si algo cambió.
