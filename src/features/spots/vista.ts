// Orientación de la vista de un spot (campo `direction` de OSM) como azimut.
const CARDINALES: Record<string, number> = {
  N: 0,
  NNE: 22.5,
  NE: 45,
  ENE: 67.5,
  E: 90,
  ESE: 112.5,
  SE: 135,
  SSE: 157.5,
  S: 180,
  SSW: 202.5,
  SW: 225,
  WSW: 247.5,
  W: 270,
  WNW: 292.5,
  NW: 315,
  NNW: 337.5,
};

/** direction de OSM: "270", "W", "200-340"… → azimut central (o null). */
export function azimutVista(d: string | null | undefined): number | null {
  if (!d) return null;
  const t = d.trim().toUpperCase();
  if (t in CARDINALES) return CARDINALES[t];
  const rango = t.match(/^(\d+(?:\.\d+)?)\s*-\s*(\d+(?:\.\d+)?)$/);
  if (rango) {
    const a = Number(rango[1]);
    let b = Number(rango[2]);
    if (b < a) b += 360;
    return ((a + b) / 2) % 360;
  }
  const n = Number(t);
  return Number.isFinite(n) ? n % 360 : null;
}
