// El calendario de 12 meses y la frase de mejores ventanas de /luz/via-lactea (spec 029b). Puro.
import { type ClaseNoche, type ColorNoche, type Noche, colorDe, noches } from "@/features/vialactea/noches";
import type { Horizonte, Nivel } from "@/features/vialactea/cielo";
import { MESES } from "@/lib/fechas";

export interface DiaCalendario {
  noche: Noche;
  color: ColorNoche;
}

export interface MesCalendario {
  /** 0-11 */
  mes: number;
  anio: number;
  dias: DiaCalendario[];
  /** ningún día del mes tiene noche útil */
  sinNoches: boolean;
}

/** Los 12 meses desde el mes de `hoy` (AAAA-MM-DD). */
export function calendario(
  lat: number,
  lon: number,
  hoy: string,
  nivel: Nivel | null,
  hz: Horizonte | null = null,
): MesCalendario[] {
  const [a0, m0] = hoy.split("-").map(Number);
  const meses: MesCalendario[] = [];
  for (let k = 0; k < 12; k++) {
    const mes = (m0 - 1 + k) % 12;
    const anio = a0 + Math.floor((m0 - 1 + k) / 12);
    const n = new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();
    const desde = `${anio}-${String(mes + 1).padStart(2, "0")}-01`;
    const dias = noches(lat, lon, desde, n, hz).map((x) => ({ noche: x, color: colorDe(x.clase, nivel) }));
    meses.push({ mes, anio, dias, sinNoches: dias.every((d) => d.noche.clase === "nada") });
  }
  return meses;
}

export interface Ventana {
  inicio: string;
  fin: string;
  color: ColorNoche;
  centro: Noche;
  noches: number;
}

/** Rachas de noches seguidas del mismo color. */
export function rachas(meses: MesCalendario[], color: ColorNoche, minimo = 3): Ventana[] {
  const todos = meses.flatMap((m) => m.dias);
  const salida: Ventana[] = [];
  let i = 0;
  while (i < todos.length) {
    if (todos[i].color !== color) {
      i++;
      continue;
    }
    let j = i;
    while (j + 1 < todos.length && todos[j + 1].color === color) j++;
    if (j - i + 1 >= minimo)
      salida.push({
        inicio: todos[i].noche.fecha,
        fin: todos[j].noche.fecha,
        color,
        centro: todos[Math.floor((i + j) / 2)].noche,
        noches: j - i + 1,
      });
    i = j + 1;
  }
  return salida;
}

/** Las 3 rachas más largas, en orden de fecha: verdes; si no hay, amarillas. */
export function mejoresVentanas(meses: MesCalendario[]): Ventana[] {
  for (const color of ["verde", "amarillo"] as const) {
    const r = rachas(meses, color);
    if (r.length)
      return r
        .sort((a, b) => b.noches - a.noches)
        .slice(0, 3)
        .sort((a, b) => a.inicio.localeCompare(b.inicio));
  }
  return [];
}

const dia = (f: string) => Number(f.slice(8));
const mesDe = (f: string) => MESES[Number(f.slice(5, 7)) - 1];

/** «Del 3 al 14 de junio» o «Del 28 de mayo al 3 de junio». */
export function rangoFechas(a: string, b: string): string {
  return mesDe(a) === mesDe(b) && a.slice(0, 4) === b.slice(0, 4)
    ? `Del ${dia(a)} al ${dia(b)} de ${mesDe(b)}`
    : `Del ${dia(a)} de ${mesDe(a)} al ${dia(b)} de ${mesDe(b)}`;
}

/** Hora a 10 min, «23:40». */
export function hora10(t: Date, tz: string): string {
  const redondeado = new Date(Math.round(t.getTime() / 600e3) * 600e3);
  return redondeado.toLocaleTimeString("es-ES", { hour: "numeric", minute: "2-digit", timeZone: tz });
}

/** «Del 3 al 14 de junio, de 23:40 a 4:10, muy bien». */
export function fraseVentana(v: Ventana, nivel: Nivel | null, tz: string): string {
  const t = v.centro.tramos;
  const horas = t.length ? `, de ${hora10(t[0].ini, tz)} a ${hora10(t[t.length - 1].fin, tz)}` : "";
  const palabra = v.color === "amarillo" ? "regular" : (nivel ?? "");
  return `${rangoFechas(v.inicio, v.fin)}${horas}${palabra ? `, ${palabra}` : ""}`;
}

/** «7 de cada 10 noches de junio suelen estar despejadas» (null sin dato). */
export function fraseNubes(pct: number | null | undefined, mes: number): string | null {
  if (pct === null || pct === undefined) return null;
  const n = Math.round(pct / 10);
  const m = MESES[mes];
  if (n <= 0) return `Casi ninguna noche de ${m} suele estar despejada`;
  if (n >= 10) return `Casi todas las noches de ${m} suelen estar despejadas`;
  return `${n} de cada 10 noches de ${m} suelen estar despejadas`;
}

/** Los meses sin noches útiles seguidos, como bloques: «de noviembre a febrero el núcleo no sale de noche». */
export function bloquesSinNoches(meses: MesCalendario[]): string[] {
  const salida: string[] = [];
  let i = 0;
  while (i < meses.length) {
    if (!meses[i].sinNoches) {
      i++;
      continue;
    }
    let j = i;
    while (j + 1 < meses.length && meses[j + 1].sinNoches) j++;
    salida.push(
      i === j
        ? `En ${MESES[meses[i].mes]} el núcleo no sale de noche`
        : `De ${MESES[meses[i].mes]} a ${MESES[meses[j].mes]} el núcleo no sale de noche`,
    );
    i = j + 1;
  }
  return salida;
}

export type { ClaseNoche };
