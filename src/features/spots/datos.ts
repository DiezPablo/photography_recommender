// Lectura de los JSON que publica el pipeline (public/datos) en tiempo de build.
// Vercel reconstruye la web con cada commit de datos, así que las páginas son estáticas.
// Solo para el servidor: los componentes de cliente importan de "./modelo".
import "server-only";
import { alCambiarDatos, leerDatos } from "@/lib/datos";
import { sitiosDePrueba } from "@/lib/prueba";
import type { Informe, SitioSinPrevision, Spot, SpotDescubierto } from "@/features/spots/modelo";

export * from "@/features/spots/modelo";

function leer<T>(fichero: string): T | null {
  return leerDatos<T>(fichero);
}

let cache: { informe: Informe | null; spots: Spot[]; sitios: Map<string, SitioSinPrevision> } | null = null;

export function cargar() {
  if (cache) return cache;
  const informe = leer<Informe>("informe.json");
  // solo para las pruebas E2E (spec 032a): una previsión de hace 20 h, para ver el aviso de previsión vieja
  if (informe && process.env.RASANTE_PRUEBA_PREVISION_VIEJA === "1")
    informe.generado = new Date(Date.now() - 20 * 36e5).toISOString();
  const geo = leer<{ features: { properties: SpotDescubierto; geometry: { coordinates: number[] } }[] }>(
    "spots.geojson",
  );
  const porId = new Map<string, SpotDescubierto>();
  for (const f of geo?.features ?? []) porId.set(f.properties.id, f.properties);
  // solo para las pruebas E2E: trata un spot del informe como sitio sin previsión (ver playwright.config.ts)
  const forzado = process.env.RASANTE_PRUEBA_SIN_PREVISION;
  const spots: Spot[] = (informe?.spots ?? [])
    .filter((s) => s.id !== forzado)
    .map((s) => ({ ...s, descubierto: porId.get(s.id) ?? null }));
  // lo que está en spots.geojson y no en el informe (los sitios añadidos, spec 028): ficha sin previsión
  const enInforme = new Set(spots.map((s) => s.id));
  const sitios = new Map<string, SitioSinPrevision>();
  for (const f of geo?.features ?? [])
    if (!enInforme.has(f.properties.id))
      sitios.set(f.properties.id, { ...f.properties, lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] });
  for (const x of sitiosDePrueba()) {
    const f = x.feature;
    sitios.set(f.properties.id as string, {
      ...(f.properties as unknown as SpotDescubierto),
      lon: f.geometry.coordinates[0],
      lat: f.geometry.coordinates[1],
    });
  }
  cache = { informe, spots, sitios };
  return cache;
}

export function getSpot(id: string): Spot | undefined {
  return cargar().spots.find((s) => s.id === id);
}

/** Un sitio sin previsión (no está en el informe) por su identificador. */
export function getSitio(id: string): SitioSinPrevision | undefined {
  return cargar().sitios.get(id);
}

alCambiarDatos(() => {
  cache = null;
});
