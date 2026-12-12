# src/ — web (Next.js 16, App Router)

- `app/`: rutas finas; la lógica va en `features/`.
  - `/` portada «¿cuándo tienes tiempo?» (spec 030e, dinámica: lee la cookie `rasante_ccaa`; `?cuando=finde`); `/buscar`: la
    consulta en la URL (`cuando`, `que`, `momento`, `ccaa` o `lat`/`lon`/`km`; spec 012, `features/consulta`). `/plan`: plan de
    varios días (spec 016, `features/plan`). `/fuentes`: fuentes y licencias de los dos modos
    (la lista está en `lib/fuentes.ts`; al añadir una fuente, añádela ahí y en `docs/datos/fuentes.md`).
  - `/luz/**`: ranking del día (`/luz`, `/luz/dia/[d]/[tipo]`), `/luz/spot/[id]`, `/luz/calendario`,
    `/luz/habitual/[mes]/[tipo]` (sin previsión: climatología × idoneidad, spec 013), `/luz/evento/[id]`,
    `/luz/alertas` (un `.ics` nacional; los de comunidad redirigen a él), `/luz/metodo`, `/luz/alinear` (la luna
    llena o el núcleo de la Vía Láctea sobre un objeto, specs 025 y 026, `features/alinear`, con `astronomy-engine`
    en el servidor). `/luz/via-lactea` (spec 031c, `features/vialactea`, dinámica): responde «dónde, qué día y a qué hora
    desde un punto»: `respuesta.ts` (`respuestaVia`: frase, ventana y «lo mejor» de `noche()` y `posicionNucleo()`, núcleo a
    10° como el pipeline), `Dibujo.tsx` (SVG de tres puntos), luego el cielo aparte, otras noches buenas por `clase` (no
    por `colorDe`) y el calendario plegado. Sin `punto`, lee la cookie `rasante_cerca`; `noche=`, `mas=` y `cambiar=1`.
  - `/fauna/**`: «Dónde ir» (`/fauna`, lista del servidor, `?cuando=hoy|finde|mes`, `?ccaa=`, `?cerca=lat,lon`; spec 030j),
    carta por cuadrícula (`/fauna/carta`, panel + el mapa común con la cuadrícula como capa; «Dónde ir» también lleva su mapa de lugares numerados), «qué veo aquí» (`/fauna/aqui`, cliente), `/fauna/lugar/[id]`,
    `/fauna/especie/[clave]`, `/fauna/evento/[id]` (un fenómeno con sus lugares, `berrea`, o la ficha de uno, `berrea-monfrague`; spec 014),
    `/fauna/calendario`,
    `/fauna/hides`, `/fauna/rarezas`, `/fauna/normas` y sus rutas JSON.
  - `/espana/*` redirige a `/fauna/*`, y las URLs de los safaris retirados (decisión 0021), a la portada
    (`next.config.ts`).
- `features/<área>/`: componentes, modelo y `datos.ts` (solo servidor, con `server-only`). Luz: `spots`,
  `eventos`, `clima`, `dron`, `alertas` (un solo `.ics`, el de toda España), `acceso` (aparcamiento, spec 023). Fauna: `fauna`, `carta`.
- `ui/`: componentes comunes; `Navegacion.tsx` (menú, barra inferior, pestañas y migas comunes; spec 031a), `CercaDeMi.tsx` (botón y formulario de zona), `IrASitio.tsx`, `ui/mapa/` (un solo mapa en toda la web, 031b y decisión 0037: `Mapa.tsx` la caja con su bloque sin JS, `useMapaBase.ts` Leaflet con OSM, `marcadores.ts` numerado, hueco, punto y elegido; lo propio de cada página es una capa encima; sin topográfico del IGN).
- `lib/`: `datos.ts` (`leerDatos`, lee `datos/*.gz`), `almacen.ts` (estado del navegador con
  `useSyncExternalStore`), `sol.ts`, `luna.ts`, `sitio.ts` (URL pública: `NEXT_PUBLIC_SITIO`).
- `/mas` (común), `/zona` (provincia o comunidad; sin JS el proxy pone la cookie `rasante_cerca` a 1 decimal y redirige a `volver`) y `/sitios?q=` («Ir a un sitio»), spec 031a.
- `proxy.ts` (Next 16, `/luz`, `/luz/dia/:d/:m`, `/buscar`, `/fauna` y `/zona`, spec 027a): `/luz` redirige (307, `no-store`) al momento que toca
  (`lib/momento.ts`, hora de Madrid) y `/luz/dia/<d>/<amanecer|atardecer|astro>` pone la cookie `rasante_momento`. La fecha
  del informe es una constante del build (`next.config.ts`, `env`); sin ella, `/luz` se sirve tal cual.
- `estilos/`: CSS por áreas; tokens en `01-tokens.css`; `12-diseno.css` y `13-carta.css` mandan sobre 01-11.

Datos: `npm run build` los descarga antes (prebuild) a `datos/*.gz`, fuera de `public/`. Solo lo que pide el
navegador va a `public/datos`. `SIN_DESCARGA=1` usa la salida local del pipeline.

Generación: casi todo en el build. Fichas de spot fuera del top 60 del día y lugares y especies de fauna van
por ISR con sus `.gz` en la función (`outputFileTracingIncludes` en
`next.config.ts`). Vercel: 1 GB por build y 30 días de despliegues (decisión 0002): vigila tamaño y número.

`npm run build:prueba` hace una segunda build (`.next-prueba`, segundo servidor en el puerto 3101) con
`RASANTE_PRUEBA_NOCHE=1`: `lib/prueba.ts` añade a los datos los sitios de noche de `e2e/datos-prueba/` para las
e2e de `e2e/noche-sitios.spec.ts` (spec 028c). No cambia nada en producción.

Pruebas visibles con Playwright (móvil y escritorio, capturas en `capturas/`); en el contenedor sirve en la IP
de la máquina (ver `playwright.config.ts`).
