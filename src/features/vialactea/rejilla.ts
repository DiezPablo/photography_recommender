// La rejilla de clases de Bortle (spec 029a, `cielo_rejilla.json`): decodificar y consultar. Puro. Opcional: si no está
// publicada, la página usa el spot del catálogo más cercano.

export interface CajaRejilla {
  lat_max: number;
  lon_min: number;
  filas: number;
  columnas: number;
  /** cada fila en RLE: [valor, repeticiones, valor, repeticiones…] */
  datos: number[][];
}

export interface DocRejilla {
  paso: number;
  atribucion?: string;
  cajas: Record<string, CajaRejilla>;
}

const filasDecodificadas = new WeakMap<number[], Uint8Array>();

function fila(pares: number[], columnas: number): Uint8Array {
  let f = filasDecodificadas.get(pares);
  if (f) return f;
  f = new Uint8Array(columnas);
  let k = 0;
  for (let i = 0; i + 1 < pares.length; i += 2)
    for (let n = 0; n < pares[i + 1] && k < columnas; n++) f[k++] = pares[i];
  filasDecodificadas.set(pares, f);
  return f;
}

/** Bortle (1-9) de la celda que contiene el punto; 0 si no hay dato (mar, fuera de las cajas). */
export function bortleDe(doc: DocRejilla | null, lat: number, lon: number): number {
  if (!doc) return 0;
  for (const c of Object.values(doc.cajas)) {
    const i = Math.floor((c.lat_max - lat) / doc.paso);
    const j = Math.floor((lon - c.lon_min) / doc.paso);
    if (i < 0 || j < 0 || i >= c.filas || j >= c.columnas) continue;
    return fila(c.datos[i], c.columnas)[j] ?? 0;
  }
  return 0;
}
