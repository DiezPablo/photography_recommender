# 0028 — Un coordinador ligero y subagentes con el modelo justo
Fecha: 2026-12-11 · Estado: vigente (sustituye el flujo de skills manuales de `docs/flujo-de-trabajo.md`)
Contexto: el flujo pensaba en que Pablo lanzara `/producto` e `/implementar`, pero en la práctica una sola sesión
larga, en Opus, lo hacía todo: specs, código, pruebas y vigilar la CI turno a turno. Los subagentes sí usaban su
modelo (Haiku, Sonnet); el gasto estaba en el hilo principal.
Decisión: la sesión principal (Sonnet) solo coordina y delega. Subagentes nuevos: `producto` (Opus, antes skill),
`implementador` (Sonnet) y `datos` (amplía `curador-datos`); siguen `verificador` y `revisor`. Las skills
`/producto` e `/implementar` lanzan esos subagentes. Los PR se abren con auto-merge. Una sesión por fase.
Consecuencias: el coordinador recibe resúmenes, no código ni logs. Opus solo donde aporta juicio. Hace falta
«Allow auto-merge» y las pruebas `python` y `web` como obligatorias en GitHub (lo activa Pablo). Si un subagente no
puede lanzar a otro, `implementador` ejecuta las pruebas él mismo.
