// La respuesta de /luz/via-lactea (spec 031c): «¿qué día, a qué hora y hacia dónde veo el núcleo desde este punto?».
// Una frase y los tres instantes del dibujo (empieza, lo mejor, acaba), sacados de `noche()` y `posicionNucleo()`: los
// mismos números y el mismo umbral de 10° que el calendario y que el pipeline. Puro.
import { Body, Illumination } from "astronomy-engine";
import { posicion } from "@/features/alinear/calculo";
import { ALTURA_MINIMA_NUCLEO, LUNA_MAXIMA, SOL_NOCHE, posicionNucleo } from "@/features/alinear/via";
import type { Horizonte } from "@/features/vialactea/cielo";
import {
  type Hito,
  type Noche,
  type Tramo,
  inicioVentana,
  noche as calcularNoche,
  nucleoVisible,
} from "@/features/vialactea/noches";
import { hora10 } from "@/features/vialactea/resumen";
import { MESES } from "@/lib/fechas";
import { fechaLocal } from "@/lib/sol";

const PASO_MEJOR = 5 * 60e3;
/** noches calculadas para buscar la próxima buena (30 días y, si no hay, hasta un año) */
const DIAS_PROXIMA = 30;
const DIAS_ANIO = 366;

export interface Resumen {
  fecha: string;
  clase: Noche["clase"];
  /** el tramo útil (el más largo si hay dos) */
  tramo: Tramo;
  ini: Hito;
  mejor: Hito;
  fin: Hito;
  /** el otro tramo, si la luna parte la noche en dos */
  otro: Tramo | null;
  /** la luna acota la ventana: se pone a esa hora (`despues`) o sale a esa hora (`antes`) */
  luna: { tipo: "despues" | "antes"; hora: Date } | null;
}

export interface RespuestaVia {
  /** la noche mostrada (fecha de la tarde), o null si no hay ninguna en doce meses */
  fecha: string | null;
  /** lo que pasa con la noche pedida o con hoy, antes de la frase */
  aviso: string | null;
  frase: string;
  resumen: Resumen | null;
}

const RUMBOS = ["norte", "noreste", "este", "sureste", "sur", "suroeste", "oeste", "noroeste"];
/** El rumbo en palabras (ocho direcciones, «sureste»). */
export const rumboPalabras = (az: number) => RUMBOS[Math.round((((az % 360) + 360) % 360) / 45) % 8];

const SEMANA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
/** «sábado 6 de marzo» */
export function diaNombre(f: string): string {
  const d = new Date(`${f}T12:00:00Z`);
  return `${SEMANA[d.getUTCDay()]} ${Number(f.slice(8))} de ${MESES[Number(f.slice(5, 7)) - 1]}`;
}

const sumarDias = (f: string, n: number) =>
  new Date(Date.parse(`${f}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
const hito = (lat: number, lon: number, t: Date): Hito => ({ t, ...posicionNucleo(lat, lon, t) });

/** Los tres instantes de una noche con núcleo: empieza, lo mejor (altura máxima dentro de la ventana) y acaba. */
export function resumenDe(lat: number, lon: number, n: Noche): Resumen | null {
  if (!n.tramos.length) return null;
  const largo = (x: Tramo) => x.fin.getTime() - x.ini.getTime();
  const tramo = n.tramos.reduce((m, x) => (largo(x) > largo(m) ? x : m));
  const otro = n.tramos.find((x) => x !== tramo) ?? null;
  let mejor = hito(lat, lon, tramo.ini);
  for (let t = tramo.ini.getTime() + PASO_MEJOR; t < tramo.fin.getTime(); t += PASO_MEJOR) {
    const h = hito(lat, lon, new Date(t));
    if (h.alt > mejor.alt) mejor = h;
  }
  const fin = hito(lat, lon, tramo.fin);
  if (fin.alt > mejor.alt) mejor = fin;
  // la luna acota la ventana si molesta esa noche y estaba sobre el horizonte justo antes o justo después
  // la fase se mide en el mismo instante que `noche()` (medio de la ventana de mediodía a mediodía)
  const medio = new Date(inicioVentana(n.fecha, lon) + 12 * 3600e3);
  let luna: Resumen["luna"] = null;
  if (Illumination(Body.Moon, medio).phase_fraction > LUNA_MAXIMA) {
    if (posicion("luna", lat, lon, new Date(tramo.ini.getTime() - 10 * 60e3)).alt > 0)
      luna = { tipo: "despues", hora: tramo.ini };
    else if (posicion("luna", lat, lon, new Date(tramo.fin.getTime() + 10 * 60e3)).alt > 0)
      luna = { tipo: "antes", hora: tramo.fin };
  }
  return {
    fecha: n.fecha,
    clase: n.clase,
    tramo,
    ini: hito(lat, lon, tramo.ini),
    mejor,
    fin,
    otro,
    luna,
  };
}

/** Por qué una noche no tiene núcleo: la luna lo tapa (con su % de luz) o está bajo el horizonte/relieve. */
function causa(lat: number, lon: number, fecha: string, hz: Horizonte | null) {
  const a = inicioVentana(fecha, lon);
  const medio = new Date(a + 12 * 3600e3);
  const luz = Illumination(Body.Moon, medio).phase_fraction;
  const pct = Math.round(luz * 100);
  if (luz <= LUNA_MAXIMA) return { tipo: "bajo" as const, pct };
  for (let t = a; t <= a + 864e5; t += 10 * 60e3) {
    const d = new Date(t);
    if (posicion("sol", lat, lon, d).alt <= SOL_NOCHE && nucleoVisible(lat, lon, d, hz).ok)
      return { tipo: "luna" as const, pct };
  }
  return { tipo: "bajo" as const, pct };
}

/**
 * La próxima noche buena desde `desde` (inclusive): la primera «buena» en 30 días; si no, la primera «corta» de esos
 * 30; si no, la primera «buena» del año (la de marzo para Madrid en diciembre) y, si no hay ninguna, la primera con núcleo.
 */
export function proximaNoche(lat: number, lon: number, desde: string, hz: Horizonte | null): Noche | null {
  let corta: Noche | null = null;
  let primera: Noche | null = null;
  for (let i = 0; i < DIAS_ANIO; i++) {
    const n = calcularNoche(lat, lon, sumarDias(desde, i), hz);
    if (n.clase === "buena") return n;
    if (n.clase === "corta") {
      if (i < DIAS_PROXIMA) corta ??= n;
      primera ??= n;
    }
    if (i === DIAS_PROXIMA - 1 && corta) return corta;
  }
  return primera;
}

/** La frase, a partir del resumen de una noche. */
export function fraseDe(r: Resumen, tz: string): string {
  const h = (t: Date) => hora10(t, tz);
  const m = r.mejor;
  const luna = r.luna
    ? r.luna.tipo === "despues"
      ? `, después de que se ponga la luna (${h(r.luna.hora)})`
      : `, antes de que salga la luna (${h(r.luna.hora)})`
    : "";
  let f =
    `El núcleo se ve ${r.clase === "corta" ? "solo un rato " : ""}la noche del ${diaNombre(r.fecha)}, ` +
    `de ${h(r.tramo.ini)} a ${h(r.tramo.fin)}${luna}, mirando al ${rumboPalabras(m.az)} (${Math.round(m.az)}°) ` +
    `a ${Math.round(m.alt)}° de altura; lo mejor, a las ${h(m.t)}.`;
  if (r.otro) f += ` Es el tramo más largo; hay otro, más corto, de ${h(r.otro.ini)} a ${h(r.otro.fin)}.`;
  return f;
}

/** «De diciembre a febrero» / «En diciembre»: los meses desde hoy hasta el anterior al de la noche mostrada. */
function mesesSin(hoy: string, destino: string): string {
  const a = Number(hoy.slice(5, 7)) - 1;
  const b = (Number(destino.slice(5, 7)) - 1 + 11) % 12;
  return a === b ? `En ${MESES[a]}` : `De ${MESES[a]} a ${MESES[b]}`;
}

/**
 * Lo que contesta la página: la noche pedida (`fecha`) o, sin ella, la próxima noche buena desde `hoy`. Si la pedida
 * no tiene núcleo, lo dice y enseña la próxima buena desde ahí.
 */
export function respuestaVia(
  lat: number,
  lon: number,
  fecha: string | null,
  tz: string,
  hz: Horizonte | null,
  hoy: string,
): RespuestaVia {
  const NINGUNA = `En los próximos doce meses el núcleo no supera los ${ALTURA_MINIMA_NUCLEO}° (o el relieve) de noche desde aquí.`;
  let n: Noche | null = null;
  let aviso: string | null = null;
  if (fecha) {
    const pedida = calcularNoche(lat, lon, fecha, hz);
    if (pedida.clase !== "nada") n = pedida;
    else {
      const c = causa(lat, lon, fecha, hz);
      aviso =
        c.tipo === "luna"
          ? `Esa noche la luna (${c.pct} %) lo tapa.`
          : `El ${Number(fecha.slice(8))} de ${MESES[Number(fecha.slice(5, 7)) - 1]} el núcleo no se ve de noche desde aquí: está bajo el horizonte (o el relieve) durante la noche cerrada.`;
      n = proximaNoche(lat, lon, sumarDias(fecha, 1), hz);
    }
  } else {
    n = proximaNoche(lat, lon, hoy, hz);
    if (n && n.fecha > sumarDias(hoy, DIAS_PROXIMA - 1))
      aviso = `${mesesSin(hoy, n.fecha)} el núcleo no se ve bien de noche aquí.`;
  }
  const r = n ? resumenDe(lat, lon, n) : null;
  if (!n || !r) return { fecha: null, aviso, frase: NINGUNA, resumen: null };
  if (aviso) aviso += ` Te enseñamos la próxima noche ${n.clase === "buena" ? "buena" : "con núcleo"}.`;
  return { fecha: n.fecha, aviso, frase: fraseDe(r, tz), resumen: r };
}

/** Las siguientes noches buenas (y cortas si no hay ninguna buena) tras `desde`, con su resumen. Tope de días calculados. */
export function otrasNoches(lat: number, lon: number, desde: string, cuantas: number, hz: Horizonte | null): Resumen[] {
  const limite = Math.max(32, cuantas * 4);
  const buenas: Resumen[] = [];
  const cortas: Resumen[] = [];
  for (let i = 1; i <= limite && buenas.length < cuantas; i++) {
    const n = calcularNoche(lat, lon, sumarDias(desde, i), hz);
    if (n.clase === "nada") continue;
    const r = resumenDe(lat, lon, n);
    if (!r) continue;
    if (n.clase === "buena") buenas.push(r);
    else if (cortas.length < cuantas) cortas.push(r);
  }
  return buenas.length ? buenas : cortas;
}

/** La noche en curso (fecha de la tarde): pasada la medianoche sigue siendo la de ayer. */
export const nocheEnCurso = (ahora: Date, lon: number): string =>
  fechaLocal(new Date(ahora.getTime() - 12 * 3600e3), 0, lon);
