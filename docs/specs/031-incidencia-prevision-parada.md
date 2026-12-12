# 031 — Incidencia: previsión de Luz parada por el cupo de Open-Meteo

Estado: hecha (incidencia de máxima prioridad, autorizada por Pablo, 12-12-2026)
Modo: Luz
Situación del fotógrafo: una tarde

## Problema
Open-Meteo responde 429 (cupo diario). Los push a main que tocan `rasante/` lanzaban previsiones completas que
gastaban el cupo. Además, con el informe viejo la web decía «mañana» al atardecer de hoy.

## Criterios de aceptación
- [x] Un push solo lanza la previsión si la última buena tiene 20 h o más; si no, no corre y no cuenta para el tope.
- [x] Ningún otro workflow llama a Open-Meteo en un push (`luz_validar.yml` queda a mano).
- [x] «Hoy»/«Mañana», títulos y la redirección de `/luz` usan la fecha real en Europa/Madrid.
- [x] Con una previsión de más de 12 h, un aviso: «Previsión de ayer a las 09:11; se actualiza en cuanto se pueda.»
- [x] Pruebas: `tests/test_toca.py` y E2E.
