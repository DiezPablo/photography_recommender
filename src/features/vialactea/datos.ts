// Los datos de /luz/via-lactea (spec 029b): spots del catálogo (cielo y horizonte) y la rejilla de Bortle, que puede
// no estar publicada (spec 029a). Solo servidor. Sin llamadas a ninguna previsión.
import "server-only";
import { rumboTexto } from "@/features/alinear/calculo";
import type { Horizonte } from "@/features/vialactea/cielo";
import type { DocRejilla } from "@/features/vialactea/rejilla";
import { leerDatos } from "@/lib/datos";
import { distanciaKm } from "@/lib/fechas";

export interface SpotVia {
  id: string;
  nombre: string;
  lat: number;
  lon: number;
  bortle: number | null;
  horizonte: Horizonte | null;
}

interface Rasgo {
  geometry: { coordinates: [number, number] };
  properties: {
    id: string;
    nombre: string;
    contaminacion?: { bortle?: number } | null;
    horizonte?: { angulos?: number[] } | null;
  };
}

let cacheSpots: SpotVia[] | undefined;
function spots(): SpotVia[] {
  if (cacheSpots) return cacheSpots;
  cacheSpots = (leerDatos<{ features: Rasgo[] }>("spots.geojson")?.features ?? []).map((f) => ({
    id: f.properties.id,
    nombre: f.properties.nombre,
    lon: f.geometry.coordinates[0],
    lat: f.geometry.coordinates[1],
    bortle: f.properties.contaminacion?.bortle ?? null,
    horizonte: f.properties.horizonte?.angulos?.length ? { angulos: f.properties.horizonte.angulos } : null,
  }));
  return cacheSpots;
}

let cacheRejilla: DocRejilla | null | undefined;
/** La rejilla de Bortle, si está publicada. */
export function cargarRejilla(): DocRejilla | null {
  if (cacheRejilla === undefined) cacheRejilla = leerDatos<DocRejilla>("cielo_rejilla.json");
  return cacheRejilla;
}

/** El spot por id, o el más cercano a menos de `maxKm` (0,2 km por defecto). */
export function spotDe(lat: number, lon: number, id: string, maxKm = 0.2): SpotVia | null {
  const todos = spots();
  const porId = id ? todos.find((s) => s.id === id) : undefined;
  if (porId) return porId;
  let mejor: SpotVia | null = null;
  let dMin = maxKm;
  for (const s of todos) {
    const d = distanciaKm({ lat, lon }, s);
    if (d <= dMin) {
      mejor = s;
      dMin = d;
    }
  }
  return mejor;
}

/** El spot con Bortle conocido más cercano, a `maxKm` o menos. */
export function cieloDeSpotCercano(lat: number, lon: number, maxKm = 15): { spot: SpotVia; km: number } | null {
  let mejor: { spot: SpotVia; km: number } | null = null;
  for (const s of spots()) {
    if (!s.bortle) continue;
    const km = distanciaKm({ lat, lon }, s);
    if (km <= maxKm && (!mejor || km < mejor.km)) mejor = { spot: s, km };
  }
  return mejor;
}

function rumbo(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const r = Math.PI / 180;
  const y = Math.sin((b.lon - a.lon) * r) * Math.cos(b.lat * r);
  const x =
    Math.cos(a.lat * r) * Math.sin(b.lat * r) -
    Math.sin(a.lat * r) * Math.cos(b.lat * r) * Math.cos((b.lon - a.lon) * r);
  return (((Math.atan2(y, x) / r) % 360) + 360) % 360;
}

export interface OscuroCerca {
  spot: SpotVia;
  km: number;
  hacia: string;
}

/** El spot del catálogo con Bortle ≤ 3 más cercano (hasta 150 km). */
export function oscuroCerca(lat: number, lon: number, maxKm = 150): OscuroCerca | null {
  let mejor: OscuroCerca | null = null;
  for (const s of spots()) {
    if (!s.bortle || s.bortle > 3) continue;
    const km = distanciaKm({ lat, lon }, s);
    if (km >= 1 && km <= maxKm && (!mejor || km < mejor.km))
      mejor = { spot: s, km, hacia: rumboTexto(rumbo({ lat, lon }, s)) };
  }
  return mejor;
}
