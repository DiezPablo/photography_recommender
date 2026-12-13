# Backlog

Una línea por spec, en orden de prioridad. Estado: `[ ]` pendiente · `[~]` en curso · `[x]` hecha.
Lo crea y reordena el subagente `producto`; lo marca como hecho `implementador` (decisión 0028).

## Ahora
- [x] 001 — Consolidación en photography_recommender (`docs/specs/001-consolidacion.md`): todas las specs de su §4 hechas
- [x] 003 — Núcleo común de "lugar" para los dos catálogos: `lugares.json` y validador (`docs/specs/003-esquema-lugar.md`)
- [x] 002 — Auditoría de cobertura y licencias: `python -m rasante auditar`, `docs/datos/` (`docs/specs/002-auditoria-datos.md`)
- [x] 017 — Cierre del repo anterior: workflows de `photo_recommender` apagados (Pablo, 15-11-2026); su web redirige con 308 a la nueva y su service worker se da de baja (18-11-2026, DiezPablo/photo_recommender#2)
- [x] 005 — Safaris del mundo, fuera de esta versión (`docs/specs/005-safaris-fuera.md`)
- [x] 006 — Un solo pipeline: Fauna en `rasante/fauna`, un único `comun`, workflows `fauna_*.yml` (`docs/specs/006-un-pipeline.md`)
- [x] 007 — Ficheros de fauna con su nombre: `espana_*` → `fauna_*` con transición sin corte; fuera rutas y `espana_rasante` (`docs/specs/007-ficheros-fauna.md`)
- [x] 018 — Cobertura de spots (`docs/specs/018-cobertura-spots.md`): selección con 20 por provincia, variedad y tope urbano; el descubrimiento solo publica con la popularidad completa y vuelve a ser mensual. 20 o más por provincia salvo Ceuta y Melilla, 20 % de cielo urbano (era 32 %); auditoría del 16-11
- [x] 019 — Lugares de fauna sin repetir: de 48 y 41 pares duplicados a 3 y 3 (`docs/specs/019-duplicados-fauna.md`)
- [x] 020 — Página única de fuentes (`/fuentes`) y créditos que faltaban (`docs/specs/020-fuentes.md`)
- [x] 021 — eBird a fondo (`docs/specs/021-ebird-a-fondo.md`): los tres bloques en producción (listas por punto, actividad por región, especies por punto)
- [x] 012 — Consulta común «cuándo / dónde / qué» en la URL (`/buscar`), lanzada desde la portada, sin JS y con pestañas Luz/Fauna (`docs/specs/012-consulta.md`)
- [x] 004 — Sistema de diseño y portada «¿cuándo tienes tiempo?», web instalable, modo noche, poda del CSS y fichas con cabecera de veredicto (`docs/specs/004-diseno-portada.md`)
- [x] 010 — Fichas de fauna: «Luz cerca» y «Fauna cerca» entre los dos catálogos, y la de especie empieza por dónde verla (`docs/specs/010-fichas-fauna.md`)
- [x] 013 — Idoneidad del lugar por momento y «lo habitual» de cada mes en `/luz/habitual` (`docs/specs/013-idoneidad.md`)
- [x] 014 — Eventos de fauna con varios lugares: la berrea en `/fauna/evento/berrea`, una sola lista de fenómenos y calendario de fauna (`docs/specs/014-eventos-fauna.md`)
- [x] 015 — «¿Dónde verlo?» en los eventos de cielo: del calendario a «lo habitual» de noche (`docs/specs/015-donde-verlo.md`)
- [x] 022 — Poda de «información justa»: fuera alineaciones, panorama, brújula del sol, marcador, Telegram, `.ics` por comunidad, alojamientos y experimentos; dron y mar en una línea (`docs/specs/022-poda.md`)
- [x] 023 — Acceso a cada spot: aparcamiento más cercano y minutos andando, en las fichas y en el plan (`docs/specs/023-acceso.md`)
- [x] 016 — Plan de varios días en `/plan`: cada día una zona con amanecer, fauna, lo que está en temporada, atardecer y, si toca, noche (`docs/specs/016-plan.md`)
- [x] 024 — Revisión de lo encontrado por el camino: nombres de especies, comillas en lugares, e2e con ECONNRESET, previsión pisada tras un descubrimiento, cupo de Open-Meteo y restos (`docs/specs/024-revision-encontrado.md`)
- [x] 025 — La luna llena sobre un objeto en `/luz/alinear`: fechas, hora y dónde ponerse a cada distancia (`docs/specs/025-luna-sobre-un-objeto.md`, decisión 0026)
- [x] 026 — El núcleo de la Vía Láctea sobre un objeto en `/luz/alinear`: hacia dónde mirar, desde dónde, qué noches sin luna y el cielo de la zona (`docs/specs/026-via-lactea-sobre-un-objeto.md`, decisión 0027)
- [x] 027 — `/luz` por momento, cerca de mí y ficha clara (`docs/specs/027-luz-por-momento.md`, decisiones 0029 y 0030), en cuatro PR:
  - [x] 027c — Factores con nombre, valor y estado en el pipeline (sin interfaz)
  - [x] 027a — Selector Amanecer | Atardecer | Noche con proxy y cookie, sin JS (diseño en la spec: listo)
  - [x] 027d — Ficha: mejor momento, «Previsión de las HH:MM», «Por qué esta nota» ✓/~/✗ y «Ver en puntos» (diseño en la spec: listo)
  - [x] 027b — Cerca de mí a 25/50/100 km con el mapa siguiendo al filtro; comunidad sin JS vía `/buscar`
- [ ] 028 — El catálogo: sitios de cuatro mapas de fotógrafos y un generador de sitios para nocturna, sin gastar
  Open-Meteo ni meteo alguna en los nocturnos (`docs/specs/028-catalogo.md`, decisión 0032), en cinco PR por este orden:
  - [x] 028a — Importar los mapas a `recursos/sitios_mapas.csv`, `sitios unir`, previsión sin los sitios añadidos, ficha mínima y línea en `/fuentes`
  - [x] 028c — Nota fija de noche (cielo + sur + acceso), «Noche en este sitio» con enlace a `/luz/via-lactea` y «Sitios para la noche» en `/luz/dia/<d>/astro`
  - [x] 028d — Aviso de espacio protegido en los sitios nocturnos
  - [x] 028b — Generador nocturno en Actions (OSM + Wikidata, Bortle ≤ 4, sur ≤ 10°, aparcamiento ≤ 2 km, Commons nocturno; 6 por provincia, 300 en total)
  - [x] 028e — Sitios de paisaje de los mapas sin previsión («lo habitual», sin enlace «para las nubes») y ensayo sin publicar de su entrada en los 1 500
- [x] 029 — La Vía Láctea aquí: cómo se ve en un punto y en qué noches, sin previsión (`docs/specs/029-via-lactea-aqui.md`, decisiones 0031 y 0038):
  - [x] 029a — Rejilla de contaminación lumínica en el pipeline (retirada: se borra en la 029c, decisión 0038)
  - [x] 029b — Página `/luz/via-lactea` y enlaces desde la ficha y la Noche
  - [x] 029c — ≈ Bortle estimado por población: `cielo_poblaciones.json`, calibración con los spots (±1 clase en ≥ 80 %) y fuera la rejilla
  - [x] 029d — La estimación en la página: manda el spot a ≤ 15 km (la calibración lo prefirió, 88 % de nivel frente a 64 %), si no la estimación, cúpula con la estimación, «no una medición» y fuera `rejilla.ts`
- [x] 031 — Incidencia: previsión parada por el cupo de Open-Meteo (`docs/specs/031-incidencia-prevision-parada.md`, decisión 0035)
- [x] 030 — Rediseño de la interfaz (`docs/specs/030-rediseno-ux-ui.md`, decisión 0033), en once PR por este orden:
  030a tokens y temas (hecha) · 030b componentes base (hecha) · 030c navegación (hecha) · 030d mapa y filtro de zona (hecha) · 030e portada (hecha) ·
  030f Luz Hoy (hecha) · 030g Noche, Vía Láctea y Sobre un objeto (hecha) · 030h ficha de spot (hecha) · 030i calendario, avisos y método (hecha) ·
  030j Fauna (hecha) · 030k consulta, plan y poda (hecha)
- [x] 031 — Segunda vuelta del rediseño: navegación común, «cerca de mí» a la vista, la Vía Láctea respondida, un solo mapa y escritorio sin apelotonar (`docs/specs/031-rediseno-navegacion.md`, decisiones 0036 y 0037), en cinco PR por este orden:
  **031d1 la fila del ranking (prioridad alta: cifra que no pisa el nombre, motivo llano en 2 líneas, números en la sans)** ·
  031a navegación y cerca de mí (hecha, PR abierto) · 031b mapa único (hecha, PR abierto) · 031c Vía Láctea (hecha) · 031d2 tipografía y escritorio (hecha, PR abierto)

## Después
(vacío)

## Cubierto por la base (no hace falta spec)
- Cuadrícula de fauna, recientes, rarezas y actividad, carta de fauna, "cerca de mí / este finde", hides y normas: ya existían en este repo y están en `/fauna`

## Descartado
- «Mis especies» y «Diario de salidas»: estado de usuario, no "dónde ir" (0016). Quitados el 13-11-2026
- Ficha única que fusione spot y lugar de fauna (0015)
- Safaris del mundo (0022) y catálogo de rutas de senderismo (0023; del que solo se aprovecha el acceso a los spots)
