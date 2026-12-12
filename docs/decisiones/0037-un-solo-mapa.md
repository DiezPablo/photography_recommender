# 0037 — Un solo mapa en toda la web: OpenStreetMap, sin el topográfico del IGN
Fecha: 2026-12-12 · Estado: vigente (concreta la 030d)
Contexto: la carta de fauna usaba el MTN del IGN a pantalla completa, con su panel, su hoja arrastrable y sus
marcadores; el resto de la web, OpenStreetMap en columna con marcadores numerados. Pablo: «me ralla verlo así».
Decisión: todos los mapas son el mismo componente (`ui/mapa/Mapa.tsx` sobre `useMapaBase`), con teselas de OSM, los
mismos controles y los marcadores de `ui/mapa/marcadores.ts`. Lo propio de cada página va como capa encima (la
cuadrícula de fauna, el sol del día, los trazos de la ficha). La carta usa la maqueta lista + mapa de Luz Hoy y
`/fauna` gana su mapa.
Consecuencias: se borran `Fondo`, `IGN_MTN`, `.capa-ign` y la maqueta a pantalla completa de la carta. Si se echa
de menos el relieve, sería una capa opcional igual para todos los mapas, nunca un mapa distinto para un modo.
