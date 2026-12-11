# Rasante — contexto para Claude Code

Web de referencia para fotógrafos de naturaleza en España: **dónde ir**. Una web, dos modos (decisión 0015):
- **Luz y cielo** (`/luz`): amanecer, atardecer, hora azul, Vía Láctea y eventos astronómicos → qué spots y cuándo.
- **Fauna** (`/fauna`): una tarde, un finde o un viaje, con o sin evento (berrea, grullas, celo…) → dónde y qué esperar.

Rasante indica el lugar y el momento; no es un planificador de toma (no competimos con PhotoPills).
Detalle en `docs/producto/vision.md` y `docs/producto/modos.md`. Qué toca hacer: `docs/producto/backlog.md`.
Cómo trabajamos: `docs/flujo-de-trabajo.md` (léelo solo si la tarea es sobre el propio proceso).

Este repositorio (antes safari_recommender) es la base desde el 13-11-2026 (decisión 0018): aquí están los
secretos y la release `datos`. El modo Luz vino de DiezPablo/photo_recommender, que queda congelado. Los safaris
del mundo que traía este repo se retiraron de la versión (decisión 0021).

## Reglas fijas
- Sin IA generativa ni LLM en el producto. Sin backend: GitHub Actions calcula, la release `datos` almacena,
  Vercel sirve (Next.js estático + ISR).
- Todo cambio de producto parte de una spec en `docs/specs/`. Sin spec, pregunta antes de programar.
- Lo construido hasta 11-2026 es un mock (decisión 0016): material aprovechable, no un contrato.
- Decisiones nuevas: un fichero corto en `docs/decisiones/` (plantilla en su README). No leas
  `docs/archivo/` salvo que se pida.
- Código, comentarios y textos en español. Python 3.12 (ruff), TypeScript (ESLint + Prettier).
- Secretos solo por variables de entorno (`GBIF_USUARIO`, `GBIF_CLAVE`, `EBIRD_CLAVE`; ver `.env.example`).
  JSON publicados sin NaN (`escribir_json` de `comun.ficheros`).
- Ética: nunca ubicaciones exactas ni recientes de especies sensibles (lince, oso, lobo…): solo zonas (0011).
- `git pull` antes de push: Actions hace commits de `public/datos/version.json`.

## Piezas (detalle en `rasante/CLAUDE.md`, `rasante/fauna/CLAUDE.md` y `src/CLAUDE.md`, se cargan al trabajar ahí)
- `rasante/`: el pipeline, `python -m rasante <orden>`. Luz en sus subpaquetes; Fauna en `rasante/fauna`
  (`python -m rasante fauna <orden>`).
- `src/`: web Next.js 16 App Router (`app/` rutas finas, `features/<área>/`, `ui/`, `lib/`, `estilos/`).
- `.github/workflows/`: `luz_*.yml` (con `luz_acceso.yml`, mensual), `fauna_*.yml`, `revision.yml` (datos escritos a mano), `pruebas.yml`.

## Cómo trabajar (decisión 0028; detalle en `docs/flujo-de-trabajo.md`)
- La sesión principal coordina y delega: `producto` (Opus) escribe specs, `implementador` (Sonnet) programa y abre
  el PR con auto-merge, `datos` analiza, `verificador` (Haiku) prueba, `revisor` revisa specs grandes.
- No programes ni leas logs, diffs o datos en la sesión principal: pásalo al subagente que toque.

## Probar
- `make check` (ruff, pytest sin red, tsc, ESLint, Prettier). E2E: `npm run build && npx playwright test`.
- En el contenedor: Playwright sirve en la IP de la máquina; Python necesita
  `REQUESTS_CA_BUNDLE=/root/.ccr/ca-bundle.crt`. Commons/Overpass/GBIF limitan: el cálculo real va en Actions.
