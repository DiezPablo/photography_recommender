// Cómo se ve la Vía Láctea en un sitio (spec 029b): el nivel por la contaminación lumínica, la cúpula de luz hacia
// donde va el núcleo y el relieve. Puro.
import { rumboTexto, destino } from "@/features/alinear/calculo";

export type Nivel = "muy bien" | "bien" | "regular" | "mal";
const NIVELES: Nivel[] = ["muy bien", "bien", "regular", "mal"];

export const RUMBOS_CUPULA = [150, 180, 210];
export const KM_CUPULA = [10, 20, 35, 50, 75];
/** como `cupula()` del pipeline, pasada a Bortle */
const BORTLE_CUPULA = 5.5;
const KM_POR_NIVEL = 16;

export function nivelBortle(b: number): Nivel {
  return b <= 2 ? "muy bien" : b === 3 ? "bien" : b === 4 ? "regular" : "mal";
}

export function bajar(n: Nivel, k = 1): Nivel {
  return NIVELES[Math.min(NIVELES.length - 1, NIVELES.indexOf(n) + k)];
}

export interface Cupula {
  rumbo: number;
  km: number;
  bortle: number;
}

/** Bortle estimado en un punto (siempre la estimación por población, también si el nivel sale de un spot). */
export type BortleEn = (lat: number, lon: number) => number;

/** La cúpula más fuerte hacia donde va el núcleo, si hay: `bortle − km/16 ≥ 5,5` y supera en 1 o más al del punto. */
export function cupula(bortleEn: BortleEn | null, lat: number, lon: number, bortlePunto?: number): Cupula | null {
  if (!bortleEn) return null;
  bortlePunto ??= bortleEn(lat, lon);
  let mejor: (Cupula & { fuerza: number }) | null = null;
  for (const rumbo of RUMBOS_CUPULA)
    for (const km of KM_CUPULA) {
      const p = destino(lat, lon, rumbo, km * 1000);
      const b = bortleEn(p.lat, p.lon);
      if (!b) continue;
      const fuerza = b - km / KM_POR_NIVEL;
      if (fuerza >= BORTLE_CUPULA && b - bortlePunto >= 1 && (!mejor || fuerza > mejor.fuerza))
        mejor = { rumbo, km, bortle: b, fuerza };
    }
  return mejor ? { rumbo: mejor.rumbo, km: mejor.km, bortle: mejor.bortle } : null;
}

export const textoCupula = (c: Cupula) =>
  `cúpula de luz hacia el ${rumboTexto(c.rumbo)} (≈ Bortle ${c.bortle} a ${c.km} km)`;

/** Altura máxima del núcleo desde una latitud (grados), sin refracción. */
export const alturaMaximaNucleo = (lat: number) => 90 - Math.abs(lat + 29.0078);

/** El horizonte de un spot (décimas de grado cada `paso`°, desde el norte). */
export interface Horizonte {
  angulos: number[];
}

export function horizonteEn(h: Horizonte, az: number): number {
  const n = h.angulos.length;
  const i = Math.round((((az % 360) + 360) % 360) / (360 / n)) % n;
  return h.angulos[i] / 10;
}

/** Lo más alto que llega el relieve entre 150° y 210°. */
export function relieveSur(h: Horizonte): number {
  let max = -90;
  for (let az = 150; az <= 210; az += 360 / h.angulos.length) max = Math.max(max, horizonteEn(h, az));
  return max;
}

export interface Valoracion {
  nivel: Nivel | null;
  /** una línea por motivo */
  motivos: { signo: "✓" | "~" | "✗"; texto: string }[];
}

export interface EntradaCielo {
  bortle: number | null;
  /** de dónde sale el Bortle, para el motivo */
  origen: string;
  lat: number;
  lon: number;
  /** estimación por población; sin ella, no hay cúpula */
  bortleEn: BortleEn | null;
  horizonte: Horizonte | null;
  /** hay spot del catálogo (el horizonte se conoce solo con él) */
  conSpot: boolean;
}

const signoDe = (n: Nivel): "✓" | "~" | "✗" => (n === "muy bien" || n === "bien" ? "✓" : n === "regular" ? "~" : "✗");

export function valorar(e: EntradaCielo): Valoracion {
  const motivos: Valoracion["motivos"] = [];
  let nivel: Nivel | null = null;
  if (e.bortle) {
    nivel = nivelBortle(e.bortle);
    motivos.push({ signo: signoDe(nivel), texto: `Cielo ≈ Bortle ${e.bortle} ${e.origen}` });
    const c = cupula(e.bortleEn, e.lat, e.lon);
    if (c) {
      nivel = bajar(nivel);
      motivos.push({ signo: "✗", texto: `Hay ${textoCupula(c)}: baja un nivel` });
    }
  } else motivos.push({ signo: "~", texto: "No sabemos cómo es el cielo aquí" });
  if (e.horizonte) {
    const r = relieveSur(e.horizonte);
    if (r >= alturaMaximaNucleo(e.lat) - 2) {
      nivel = "mal";
      motivos.push({ signo: "✗", texto: `Mal: el relieve tapa el núcleo (llega a ${Math.round(r)}° al sur)` });
    } else if (r > 10) {
      if (nivel) nivel = bajar(nivel);
      motivos.push({ signo: "~", texto: `El relieve al sur llega a ${Math.round(r)}°: baja un nivel` });
    } else motivos.push({ signo: "✓", texto: "El sur está despejado de relieve" });
  } else
    motivos.push({
      signo: "~",
      texto: e.conSpot
        ? "No conocemos el relieve de este spot"
        : "El horizonte no lo conocemos: busca el sur despejado",
    });
  return { nivel, motivos };
}
