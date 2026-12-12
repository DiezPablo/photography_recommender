// Las noches de un punto en que se ve el núcleo de la Vía Láctea (spec 029b). Minutos «útiles» de cada noche: sol a
// −18° o menos, núcleo a 10° o más (o sobre el relieve en su azimut, si se conoce) y luna bajo el horizonte o con menos
// del 15 % iluminado. Se muestrea cada 20 min y los cruces se afinan por bisección. Puro.
import { Body, Illumination } from "astronomy-engine";
import { posicion } from "@/features/alinear/calculo";
import { ALTURA_MINIMA_NUCLEO, LUNA_MAXIMA, SOL_NOCHE, posicionNucleo } from "@/features/alinear/via";
import { type Horizonte, horizonteEn } from "@/features/vialactea/cielo";

export type ClaseNoche = "buena" | "corta" | "nada";
/** núcleo a esta altura o más en las horas útiles para que la noche sea «buena» */
export const ALTURA_BUENA = 15;
export const MINUTOS_BUENA = 120;
export const MINUTOS_CORTA = 30;

export interface Tramo {
  ini: Date;
  fin: Date;
}

export interface Noche {
  /** fecha de la tarde, AAAA-MM-DD */
  fecha: string;
  minutos: number;
  tramos: Tramo[];
  /** altura máxima del núcleo en los tramos útiles (0 si no hay) */
  altura: number;
  clase: ClaseNoche;
}

const PASO = 20 * 60e3;
const MIN_PRECISION = 20e3;

/** el mediodía solar de la fecha en el punto: la ventana de una noche va de uno al siguiente */
export function inicioVentana(fecha: string, lon: number): number {
  return Date.parse(`${fecha}T12:00:00Z`) - (lon / 15) * 3600e3;
}

/** Umbral de altura del núcleo en un instante: 10° o el relieve en su azimut, el mayor. */
export function nucleoVisible(lat: number, lon: number, t: Date, hz: Horizonte | null) {
  const p = posicionNucleo(lat, lon, t);
  const umbral = hz ? Math.max(ALTURA_MINIMA_NUCLEO, horizonteEn(hz, p.az)) : ALTURA_MINIMA_NUCLEO;
  return { ok: p.alt >= umbral, alt: p.alt, az: p.az };
}

function bisecar(f: (t: number) => boolean, falso: number, cierto: number): number {
  let a = falso;
  let b = cierto;
  while (Math.abs(b - a) > MIN_PRECISION) {
    const m = (a + b) / 2;
    if (f(m)) b = m;
    else a = m;
  }
  return b;
}

/** Tramos en [a, b] en los que `f` es cierta. */
function tramos(f: (t: number) => boolean, a: number, b: number, paso = PASO): Tramo[] {
  const salida: Tramo[] = [];
  let anterior = a;
  let antes = f(a);
  let ini: number | null = antes ? a : null;
  for (let t = a + paso; ; t += paso) {
    const tt = Math.min(t, b);
    const ahora = f(tt);
    if (ahora && !antes) ini = bisecar(f, anterior, tt);
    else if (!ahora && antes) {
      // el cruce es el último instante cierto: bisecamos al revés
      const fin = bisecar((x) => !f(x), anterior, tt);
      salida.push({ ini: new Date(ini!), fin: new Date(fin) });
      ini = null;
    }
    antes = ahora;
    anterior = tt;
    if (tt >= b) break;
  }
  if (ini !== null) salida.push({ ini: new Date(ini), fin: new Date(b) });
  return salida;
}

const sumar = (ts: Tramo[]) => ts.reduce((s, x) => s + (x.fin.getTime() - x.ini.getTime()) / 60e3, 0);

export function noche(lat: number, lon: number, fecha: string, hz: Horizonte | null = null): Noche {
  const a = inicioVentana(fecha, lon);
  const b = a + 864e5;
  const molesta = Illumination(Body.Moon, new Date((a + b) / 2)).phase_fraction > LUNA_MAXIMA;
  const util = (ms: number) => {
    const t = new Date(ms);
    if (posicion("sol", lat, lon, t).alt > SOL_NOCHE) return false;
    if (!nucleoVisible(lat, lon, t, hz).ok) return false;
    return !molesta || posicion("luna", lat, lon, t).alt <= 0;
  };
  const ts = tramos(util, a, b);
  const minutos = Math.round(sumar(ts));
  let altura = 0;
  for (const x of ts)
    for (let t = x.ini.getTime(); t <= x.fin.getTime() + 1; t += PASO)
      altura = Math.max(altura, posicionNucleo(lat, lon, new Date(t)).alt);
  const clase: ClaseNoche =
    minutos >= MINUTOS_BUENA && altura >= ALTURA_BUENA ? "buena" : minutos >= MINUTOS_CORTA ? "corta" : "nada";
  return { fecha, minutos, tramos: ts, altura, clase };
}

/** Las noches desde la fecha (AAAA-MM-DD) durante `dias` días. */
export function noches(lat: number, lon: number, desde: string, dias: number, hz: Horizonte | null = null): Noche[] {
  const t0 = Date.parse(`${desde}T12:00:00Z`);
  return Array.from({ length: dias }, (_, i) =>
    noche(lat, lon, new Date(t0 + i * 864e5).toISOString().slice(0, 10), hz),
  );
}

export type ColorNoche = "verde" | "amarillo" | "gris";
/** Color = noche × sitio (nivel null: solo la noche). */
export function colorDe(clase: ClaseNoche, nivel: string | null): ColorNoche {
  if (clase === "nada") return "gris";
  if (nivel === "mal") return "gris";
  if (clase === "buena") return nivel === "regular" ? "amarillo" : "verde";
  return "amarillo";
}

export interface Hito {
  t: Date;
  alt: number;
  az: number;
}

export interface DetalleNoche {
  fecha: string;
  cerrada: Tramo | null;
  aparece: Hito | null;
  maximo: Hito | null;
  /** cuándo deja de servir y por qué */
  deja: (Hito & { motivo: "se oculta" | "amanece" }) | null;
  luna: string;
  noche: Noche;
}

const hhmm = (t: Date, tz: string) =>
  t.toLocaleTimeString("es-ES", { hour: "numeric", minute: "2-digit", timeZone: tz });

export function detalle(
  lat: number,
  lon: number,
  fecha: string,
  tz: string,
  hz: Horizonte | null = null,
): DetalleNoche {
  const a = inicioVentana(fecha, lon);
  const b = a + 864e5;
  const n = noche(lat, lon, fecha, hz);
  const cerrada = tramos((ms) => posicion("sol", lat, lon, new Date(ms)).alt <= SOL_NOCHE, a, b, 5 * 60e3)[0] ?? null;
  const visible = tramos((ms) => nucleoVisible(lat, lon, new Date(ms), hz).ok, a, b, 5 * 60e3);
  // el pase del núcleo que coincide con la noche cerrada (o el primero)
  const pase = (cerrada && visible.find((x) => x.fin > cerrada.ini && x.ini < cerrada.fin)) ?? visible[0] ?? null;
  const hito = (t: Date): Hito => ({ t, ...posicionNucleo(lat, lon, t) });
  let maximo: Hito | null = null;
  if (pase)
    for (let t = pase.ini.getTime(); t <= pase.fin.getTime(); t += 5 * 60e3) {
      const h = hito(new Date(t));
      if (!maximo || h.alt > maximo.alt) maximo = h;
    }
  let deja: DetalleNoche["deja"] = null;
  if (pase) {
    const amanece = cerrada && cerrada.fin < pase.fin;
    deja = amanece ? { ...hito(cerrada!.fin), motivo: "amanece" } : { ...hito(pase.fin), motivo: "se oculta" };
  }
  return {
    fecha,
    cerrada,
    aparece: pase ? hito(pase.ini) : null,
    maximo,
    deja,
    luna: cerrada ? textoLuna(lat, lon, cerrada, tz) : "sin noche cerrada",
    noche: n,
  };
}

function textoLuna(lat: number, lon: number, c: Tramo, tz: string): string {
  const ilum = Illumination(Body.Moon, new Date((c.ini.getTime() + c.fin.getTime()) / 2)).phase_fraction;
  const pct = `${Math.round(ilum * 100)} % iluminada`;
  if (ilum <= LUNA_MAXIMA) return `no molesta en toda la noche (${pct})`;
  const arriba = (ms: number) => posicion("luna", lat, lon, new Date(ms)).alt > 0;
  const t = tramos((ms) => !arriba(ms), c.ini.getTime(), c.fin.getTime(), 10 * 60e3);
  if (!t.length) return `molesta toda la noche (${pct})`;
  const libre = t[0];
  const alPrincipio = libre.ini.getTime() <= c.ini.getTime() + 1;
  const alFinal = libre.fin.getTime() >= c.fin.getTime() - 1;
  if (alPrincipio && alFinal) return "no molesta en toda la noche (la luna está bajo el horizonte)";
  if (alPrincipio) return `molesta desde las ${hhmm(libre.fin, tz)}, cuando sale (${pct})`;
  if (alFinal) return `molesta hasta las ${hhmm(libre.ini, tz)}, cuando se pone (${pct})`;
  return `molesta hasta las ${hhmm(libre.ini, tz)}, cuando se pone, y desde las ${hhmm(libre.fin, tz)}, cuando sale (${pct})`;
}
