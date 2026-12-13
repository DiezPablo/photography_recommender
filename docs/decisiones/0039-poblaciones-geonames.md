# 0039 — Poblaciones del cielo estimado: GeoNames, no el nomenclátor del IGN

Fecha: 13-12-2026. Spec 029c (pregunta 1).

**Decisión**: `cielo_poblaciones.json` sale de `ES.zip` de GeoNames (CC BY 4.0), clase `P`, 1 000 habitantes o más y sin
duplicados a menos de 1 km. Descarga directa y estable desde Actions.

**Por qué**: el nomenclátor del IGN/CNIG se baja desde un formulario sin URL estable que no pudimos automatizar ni
comprobar. GeoNames trae ~3 150 núcleos de 1 000 o más habitantes (la spec preveía ~5 000), con población a veces
antigua o a nivel de municipio. La calibración contra los spots absorbe parte de ese sesgo; si el acierto no llega,
el job no publica.

**Revisar** si el acierto es bajo: cambiar a la fuente del IGN (padrón por entidad) solo toca `leer_geonames`.
