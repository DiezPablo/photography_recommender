// El cielo de un punto estimado por la población cercana (specs 029c y 029d, decisión 0038): ley de Walker sobre los
// núcleos de `cielo_poblaciones.json`. Puro. La fórmula es la de `rasante/cielo/poblacion.py`, línea a línea;
// `tests/fixtures/cielo_estimacion_casos.json` vigila que den lo mismo. Opcional: sin el fichero, la página usa el
// spot más cercano.

export interface ModeloCielo {
  exponente: number;
  km_max: number;
  hab_km2: number;
  k: number;
  fondo: number;
  cortes: number[];
  calibracion?: { spots: number; pct_exacto: number; pct_pm1: number };
}

export interface DocPoblaciones {
  fuente?: string;
  licencia?: string;
  atribucion?: string;
  modelo: ModeloCielo;
  /** [lat, lon, población] */
  puntos: [number, number, number][];
}

const RADIO_TIERRA = 6371.0;
const GRADO_KM = 111.195;

function distanciaKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180;
  const p1 = lat1 * rad;
  const p2 = lat2 * rad;
  const a = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 2 * RADIO_TIERRA * Math.asin(Math.sqrt(a));
}

/** S = Σ Pᵢ · max(dᵢ, rᵢ)^−exponente, sobre los núcleos a dᵢ ≤ km_max; rᵢ = max(1, √(Pᵢ / hab_km2)) km. */
export function brillo(doc: DocPoblaciones, lat: number, lon: number): number {
  const m = doc.modelo;
  // descarte barato por latitud (un grado son ≥ 111 km): no cambia el resultado
  const dLat = m.km_max / GRADO_KM + 0.01;
  let s = 0;
  for (const [plat, plon, pob] of doc.puntos) {
    if (Math.abs(plat - lat) > dLat) continue;
    const d = distanciaKm(lat, lon, plat, plon);
    if (d > m.km_max) continue;
    const r = Math.max(1, Math.sqrt(pob / m.hab_km2));
    s += pob * Math.max(d, r) ** -m.exponente;
  }
  return s;
}

/** Bortle (1-9) = 1 + cuántos cortes de R = K·S + F quedan por debajo o iguales (como `bisect_right`). */
export function bortleEstimado(doc: DocPoblaciones, lat: number, lon: number): number {
  const r = doc.modelo.k * brillo(doc, lat, lon) + doc.modelo.fondo;
  return 1 + doc.modelo.cortes.filter((c) => c <= r).length;
}

export interface SpotCielo {
  nombre: string;
  bortle: number | null;
}

export interface CieloPunto {
  bortle: number | null;
  /** de dónde sale, para decirlo en la línea de cielo */
  origen: string;
}

/**
 * De dónde sale el Bortle de un punto (decisión 0038, regla de la 029d tras la calibración):
 * el punto es un spot → su Bortle del atlas; hay un spot con Bortle a ≤ 15 km → el suyo; si no, la estimación;
 * sin fichero ni spot, nada.
 */
export function cieloDelPunto(e: {
  doc: DocPoblaciones | null;
  lat: number;
  lon: number;
  spot: SpotCielo | null;
  cercano: { spot: SpotCielo; km: number } | null;
}): CieloPunto {
  if (e.spot?.bortle) return { bortle: e.spot.bortle, origen: "(atlas de D. Lorenz, en este spot)" };
  if (e.cercano?.spot.bortle)
    return {
      bortle: e.cercano.spot.bortle,
      origen: `(del spot ${e.cercano.spot.nombre}, a ${e.cercano.km.toLocaleString("es-ES", { maximumFractionDigits: 0 })} km)`,
    };
  if (e.doc)
    return {
      bortle: bortleEstimado(e.doc, e.lat, e.lon),
      origen: "(estimación propia a partir de la población cercana, no una medición)",
    };
  return { bortle: null, origen: "" };
}
