// «Dónde ir» en fauna (spec 030j), en el servidor: los lugares de una comunidad (o de toda España) con lo que se ve en
// el mes, ordenados por especies esperadas (rarefacción a 100 registros), y su nivel de la escala por cuartiles entre
// todos los lugares de España con datos ese mes. Todo sale de un precálculo en memoria por mes (una pasada por los
// lugares, sin dependencias de dónde se mire): determinista, y en frío es una sola pasada por mes y proceso.
// Los lugares de fauna no llevan comunidad: se toma la del spot más cercano a menos de 80 km (decisión 0034), y solo se
// calcula para los lugares que se recorren al llenar una lista. Los nombres de especies sensibles nunca se destacan
// (decisión 0011; ver `aLugarCerca`).
import "server-only";
import type { Nivel } from "@/features/escala";
import {
  type LugarCerca,
  actividadPunto,
  aLugarCerca,
  cargarLugares,
  esperadasLugar,
  lugaresCerca,
} from "@/features/fauna/datos";
import type { LugarFauna } from "@/features/fauna/zonas";
import { cargar } from "@/features/spots/datos";
import { celda } from "@/lib/rejilla";
import { distanciaKm } from "@/lib/fechas";
import { alCambiarDatos } from "@/lib/datos";

const KM_CCAA = 80;

const ccaaCache = new Map<string, string | null>();

/** La comunidad del lugar: la del spot más cercano (hasta 80 km). */
export function ccaaDeLugar(l: Pick<LugarFauna, "id" | "lat" | "lon">): string | null {
  const ya = ccaaCache.get(l.id);
  if (ya !== undefined) return ya;
  let mejor: string | null = null;
  let dmin = KM_CCAA;
  for (const s of cargar().spots) {
    const c = s.ccaa ?? s.descubierto?.ccaa;
    if (!c || Math.abs(s.lat - l.lat) > 1.2) continue;
    const d = distanciaKm(l, s);
    if (d < dmin) {
      dmin = d;
      mejor = c;
    }
  }
  ccaaCache.set(l.id, mejor);
  return mejor;
}

interface Evaluado {
  l: LugarFauna;
  esperadas: number;
}
interface DelMes {
  /** de más a menos esperadas; a igualdad, por id (orden estable) */
  orden: Evaluado[];
  /** las esperadas de los que tienen datos, de menor a mayor, para el nivel */
  valores: number[];
}

const porMes = new Map<number, DelMes>();

/** Un punto de eBird por cuadrícula (el de más listas en 30 días y, a igualdad, el de más especies): los de una misma
 * cuadrícula tienen los mismos datos y en una ciudad llenarían la lista de plazas. Igual que `lugaresCerca`. */
function sinRepetirCuadricula(todos: LugarFauna[]): LugarFauna[] {
  const peso = (l: LugarFauna): [number, number] => [actividadPunto(l.id)?.l30 ?? 0, l.e ?? 0];
  const mejor = new Map<string, LugarFauna>();
  for (const l of todos) {
    if (!l.id.startsWith("eb-")) continue;
    const c = celda(l.lat, l.lon);
    const ya = mejor.get(c);
    if (!ya) mejor.set(c, l);
    else {
      const [a30, aE] = peso(l);
      const [b30, bE] = peso(ya);
      if (a30 > b30 || (a30 === b30 && (aE > bE || (aE === bE && l.id < ya.id)))) mejor.set(c, l);
    }
  }
  return todos.filter((l) => !l.id.startsWith("eb-") || mejor.get(celda(l.lat, l.lon)) === l);
}

function delMes(mes: number): DelMes {
  const ya = porMes.get(mes);
  if (ya) return ya;
  const orden = sinRepetirCuadricula(cargarLugares())
    .map((l) => ({ l, esperadas: esperadasLugar(l, mes) }))
    .sort((a, b) => b.esperadas - a.esperadas || (a.l.id < b.l.id ? -1 : 1));
  const valores = orden
    .filter((x) => x.esperadas > 0)
    .map((x) => x.esperadas)
    .reverse();
  const r = { orden, valores };
  porMes.set(mes, r);
  return r;
}

/** Primera posición de `valores` (ordenado) con valor >= v, y con valor > v. */
function limites(valores: number[], v: number): [number, number] {
  const buscar = (estricto: boolean) => {
    let a = 0;
    let b = valores.length;
    while (a < b) {
      const m = (a + b) >> 1;
      if (estricto ? valores[m] <= v : valores[m] < v) a = m + 1;
      else b = m;
    }
    return a;
  };
  return [buscar(false), buscar(true)];
}

/** El nivel 1-4: el cuartil del lugar entre los lugares de España con datos ese mes. Los empates cuentan por la mitad
 * (rango medio), así que iguales dan siempre el mismo nivel; sin datos (0 esperadas), 1. */
export function nivelDe(esperadas: number, mes: number): Nivel {
  const { valores } = delMes(mes);
  if (esperadas <= 0 || !valores.length) return 1;
  const [debajo, hasta] = limites(valores, esperadas);
  const p = (debajo + hasta) / 2 / valores.length;
  return p >= 0.75 ? 4 : p >= 0.5 ? 3 : p >= 0.25 ? 2 : 1;
}

export interface FilaLugarFauna {
  l: LugarCerca;
  nivel: Nivel;
  ccaa: string | null;
}

const fila = (x: Evaluado, mes: number, km = 0): FilaLugarFauna => ({
  l: aLugarCerca(x.l, km, mes),
  nivel: nivelDe(x.esperadas, mes),
  ccaa: ccaaDeLugar(x.l),
});

/** Los lugares de una comunidad (o de toda España) en un mes, de más a menos especies esperadas. */
export function listaLugares(zona: string | null, mes: number, max = 15): FilaLugarFauna[] {
  const elegidos: Evaluado[] = [];
  // la comunidad solo se calcula para los que se recorren hasta llenar la lista
  for (const x of delMes(mes).orden) {
    if (elegidos.length >= max || x.esperadas <= 0) break;
    if (!zona || ccaaDeLugar(x.l) === zona) elegidos.push(x);
  }
  return elegidos.map((x) => fila(x, mes));
}

/** Los lugares a menos de `km` de un punto, con su nivel. */
export function listaCerca(lat: number, lon: number, mes: number, km: number, max = 15): FilaLugarFauna[] {
  return lugaresCerca(lat, lon, mes, max, km).map((l) => ({
    l,
    ccaa: ccaaDeLugar(l),
    nivel: nivelDe(esperadasLugar(l, mes), mes),
  }));
}

alCambiarDatos(() => {
  ccaaCache.clear();
  porMes.clear();
});
