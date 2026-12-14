# 0042 — Variante en k3s con back y PostgreSQL (rama `k3s`)
Fecha: 2026-12-14 · Estado: en pruebas (no sustituye a la 0001 en `main`)
Contexto: servidor casero para aprender; se quiere separar front y back y tener base de datos.
Decisión: en la rama `k3s`, un CronJob carga la release `datos` en PostgreSQL, un back FastAPI de solo lectura
sirve los documentos y Next los mantiene en memoria, refrescados cada minuto (`src/lib/sincronizar.ts`). Se guardan
como `json` (no `jsonb`) para conservar el orden de las claves.
Consecuencias: `leerDatos` sigue siendo síncrona. Si el back no responde, la web usa los datos de su build. Esta
rama no está pensada para Vercel. Tablas relacionales, en una decisión posterior.
