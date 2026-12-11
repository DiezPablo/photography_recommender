# 0009 — Respeto de límites de APIs gratuitas
Fecha: 2026-10-23 · Estado: vigente
Contexto: Open-Meteo (10 000 llamadas/día), Commons (429), Overpass (cortes), GBIF e iNaturalist limitan.
Decisión: rejillas compartidas y 10 variables por punto en Open-Meteo, 2 previsiones al día; User-Agent
descriptivo, `Retry-After`, `maxlag`, espejos de Overpass, ≤ 1 pet/s a iNaturalist; extracto PBF para
consultas nacionales; trabajos largos incrementales con `--minutos` y caché entre ejecuciones de Actions.
Consecuencias: nuevos workflows deben sumar su consumo al de `datos.yml` y no solaparse en la misma API.

Actualización 12-2026: el cliente tiene un presupuesto de 4500 llamadas por hora natural y duerme a la hora siguiente de forma proactiva (una previsión hace ~5900; el límite horario es 5000). El diario (10 000) sigue superado con 2 ejecuciones al día (~11 900).

Actualización 11-12-2026 (cupo diario): una ejecución gastaba ~6 180 llamadas y dos al día ~12 400 frente a 10 000. Medidas: el camino de 40 km se pide con el perfil vertical (rejilla 0,5°, mismas nubes en la misma petición); camino de 80 km a 0,5° y de 150 km a 1,0° (el de 15 km sigue en 0,1°); Marine a 0,2°; la ejecución de mediodía (11:00 o más, con informe de hoy) no pide perfil ni Marine y hereda niebla, mar y vapor de agua del informe de la mañana. El log desglosa las llamadas por bloque. Pendiente de comprobar: que la rejilla gruesa del camino no empeora las notas.
