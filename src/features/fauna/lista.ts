// «Dónde ir» en fauna (spec 030j), en el servidor: los lugares de una comunidad (o de toda España) con lo que se ve en
// el mes, ordenados por especies esperadas, y su nivel de la escala por cuartiles entre los lugares de ese mes.
// Los lugares de fauna no llevan comunidad: se toma la del spot más cercano a menos de 80 km (aproximación; el
// pipeline no calcula la comunidad de un lugar de fauna). Solo zonas y lugares, nunca puntos de especies sensibles (0011).
import "server-only";
import type { Nivel } from "@/features/escala";
import { type LugarCerca, cargarLugares, lugaresCerca } from "@/features/fauna/datos";
import type { LugarFauna } from "@/features/fauna/zonas";
import { cargar } from "@/features/spots/datos";
import { distanciaKm } from "@/lib/fechas";

const KM_CCAA = 80;
const MAX_CANDIDATOS = 90;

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

/** Orden de interés al elegir candidatos: destacados, espacios y observatorios, y los puntos de eBird con más especies. */
function prioridad(l: LugarFauna): number {
  if (l.id.startsWith("zona-")) return 3e6;
  if (!l.id.startsWith("eb-")) return 2e6 + (l.e ?? 0);
  return l.e ?? 0;
}

const porMes = new Map<number, LugarCerca[]>();

/** Lugares evaluados en un mes en toda España (los candidatos más interesantes, con sus especies esperadas). */
function evaluados(mes: number): LugarCerca[] {
  const ya = porMes.get(mes);
  if (ya) return ya;
  const todos = cargarLugares();
  const candidatos = [...todos].sort((a, b) => prioridad(b) - prioridad(a));
  const res = new Map<string, LugarCerca>();
  // por comunidad se reservan sitios: si no, las mejores de España se llevarían todo el cupo
  const porCcaa = new Map<string, number>();
  for (const l of candidatos) {
    if (res.size >= MAX_CANDIDATOS * 6) break;
    const c = ccaaDeLugar(l) ?? "";
    if ((porCcaa.get(c) ?? 0) >= MAX_CANDIDATOS) continue;
    const r = lugaresCerca(l.lat, l.lon, mes, 25, 0).find((x) => x.id === l.id);
    if (!r) continue;
    porCcaa.set(c, (porCcaa.get(c) ?? 0) + 1);
    res.set(l.id, r);
  }
  const lista = [...res.values()];
  porMes.set(mes, lista);
  return lista;
}

/** Umbrales de los cuartiles de especies esperadas entre los lugares evaluados del mes. */
export function umbralesMes(mes: number): [number, number, number] {
  const v = evaluados(mes)
    .map((l) => l.esperadas)
    .sort((a, b) => a - b);
  const q = (p: number) => v[Math.min(v.length - 1, Math.floor(p * v.length))] ?? 0;
  return [q(0.25), q(0.5), q(0.75)];
}

/** El nivel 1-4 (cuartil del lugar entre los de su mes). */
export function nivelDe(esperadas: number, mes: number): Nivel {
  const [a, b, c] = umbralesMes(mes);
  return esperadas >= c ? 4 : esperadas >= b ? 3 : esperadas >= a ? 2 : 1;
}

export interface FilaLugarFauna {
  l: LugarCerca;
  nivel: Nivel;
  ccaa: string | null;
}

/** Los lugares de una comunidad (o de toda España) en un mes, de más a menos especies esperadas. */
export function listaLugares(zona: string | null, mes: number, max = 15): FilaLugarFauna[] {
  return evaluados(mes)
    .map((l) => ({ l, ccaa: ccaaDeLugar(l) }))
    .filter((x) => !zona || x.ccaa === zona)
    .sort((a, b) => b.l.esperadas - a.l.esperadas)
    .slice(0, max)
    .map((x) => ({ ...x, nivel: nivelDe(x.l.esperadas, mes) }));
}

/** Los lugares a menos de `km` de un punto, con su nivel. */
export function listaCerca(lat: number, lon: number, mes: number, km: number, max = 15): FilaLugarFauna[] {
  return lugaresCerca(lat, lon, mes, max, km).map((l) => ({
    l,
    ccaa: ccaaDeLugar(l),
    nivel: nivelDe(l.esperadas, mes),
  }));
}
