// El cielo más oscuro cerca de un punto (spec 029b): el spot del catálogo con Bortle ≤ 3 más cercano. Puro.
import { rumboTexto } from "@/features/alinear/calculo";
import { distanciaKm } from "@/lib/fechas";

export interface SpotOscuro {
  id: string;
  nombre: string;
  lat: number;
  lon: number;
  bortle: number | null;
}

export interface OscuroCerca {
  spot: SpotOscuro;
  km: number;
  /** «norte», «sudeste»… */
  hacia: string;
}

function rumbo(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const r = Math.PI / 180;
  const y = Math.sin((b.lon - a.lon) * r) * Math.cos(b.lat * r);
  const x =
    Math.cos(a.lat * r) * Math.sin(b.lat * r) -
    Math.sin(a.lat * r) * Math.cos(b.lat * r) * Math.cos((b.lon - a.lon) * r);
  return (((Math.atan2(y, x) / r) % 360) + 360) % 360;
}

/** El más cercano de `spots` con Bortle ≤ 3, a entre 1 y `maxKm` km. */
export function buscarOscuro(spots: SpotOscuro[], lat: number, lon: number, maxKm = 150): OscuroCerca | null {
  let mejor: OscuroCerca | null = null;
  for (const s of spots) {
    if (!s.bortle || s.bortle > 3) continue;
    const km = distanciaKm({ lat, lon }, s);
    if (km >= 1 && km <= maxKm && (!mejor || km < mejor.km))
      mejor = { spot: s, km, hacia: rumboTexto(rumbo({ lat, lon }, s)) };
  }
  return mejor;
}
