// Los datos de /luz/via-lactea (spec 029b): spots del catálogo (cielo y horizonte) y las poblaciones para estimar el cielo,
// que pueden no estar publicadas (spec 029d). Solo servidor. Sin llamadas a ninguna previsión.
import "server-only";
import type { Horizonte } from "@/features/vialactea/cielo";
import type { DocPoblaciones } from "@/features/vialactea/estimacion";
import { type OscuroCerca, buscarOscuro } from "@/features/vialactea/oscuro";
import { alCambiarDatos, leerDatos } from "@/lib/datos";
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

let cachePoblaciones: DocPoblaciones | null | undefined;
/** Los núcleos de población y el modelo del cielo estimado, si están publicados. */
export function cargarPoblaciones(): DocPoblaciones | null {
  if (cachePoblaciones === undefined) cachePoblaciones = leerDatos<DocPoblaciones>("cielo_poblaciones.json");
  return cachePoblaciones;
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

/** El spot del catálogo con Bortle ≤ 3 más cercano (hasta 150 km). */
export function oscuroCerca(lat: number, lon: number, maxKm = 150): OscuroCerca | null {
  return buscarOscuro(spots(), lat, lon, maxKm);
}

alCambiarDatos(() => {
  cacheSpots = undefined;
  cachePoblaciones = undefined;
});
