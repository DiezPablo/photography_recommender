// Lo que contesta la portada (spec 030e): el mejor plan de luz de hoy o del finde en tu zona, el lugar o fenómeno de
// fauna, la noche y lo que está en temporada. Solo servidor; la página solo lo pinta.
import "server-only";
import type { Nivel } from "@/features/escala";
import { filasHabituales } from "@/features/clima/habitual";
import { activoEn, ambito, cargarEventos, type EventoNaturaleza } from "@/features/eventos/datos";
import { type LugarCerca, lugaresCerca } from "@/features/fauna/datos";
import { type Filtro, cargar } from "@/features/spots/datos";
import { filasRanking } from "@/features/spots/ranking";
import type { FilaRanking } from "@/features/spots/tipos";
import { elegirMomento } from "@/lib/momento";
import { lunaDeLaNoche } from "@/lib/luna";

/** La comunidad guardada en la cookie, resuelta contra las de los datos («Asturias» → «Principado de Asturias»). */
export function resolverZona(cookie: string | undefined, comunidades: string[]): string | null {
  if (!cookie) return null;
  let v = cookie;
  try {
    v = decodeURIComponent(cookie);
  } catch {
    /* tal cual */
  }
  const q = v.trim().toLowerCase();
  if (!q) return null;
  return comunidades.find((c) => c.toLowerCase() === q) ?? comunidades.find((c) => c.toLowerCase().includes(q)) ?? null;
}

export interface PlanLuz {
  fila: FilaRanking | null;
  /** el momento y el día a los que lleva «Ver los 20 mejores» */
  d: number;
  filtro: Filtro;
  /** true si la fila sale de la zona pedida (o no se pidió zona) */
  enZona: boolean;
  /** sin previsión que cubra el día: lo habitual */
  habitual: boolean;
  mes: number;
}

export function diaFinde(fechas: string[]): number | null {
  const i = fechas.findIndex((f, k) => k > 0 && [6, 0].includes(new Date(`${f}T12:00:00Z`).getUTCDay()));
  return i >= 0 ? i : null;
}

export function planDeLuz(cuando: "hoy" | "finde", zona: string | null, ahora = new Date()): PlanLuz {
  const fechas = cargar().informe?.fechas ?? [];
  const hoy = fechas[0] ?? ahora.toISOString().slice(0, 10);
  const mes = Number(hoy.slice(5, 7)) - 1;
  let d = 0;
  let filtro: Filtro = "todos";
  if (cuando === "finde") {
    const f = diaFinde(fechas);
    if (f === null) {
      const h = filasHabituales(mes, "atardecer");
      const dentro = zona ? h.filter((x) => x.ccaa === zona) : h;
      return {
        fila: dentro[0] ?? h[0] ?? null,
        d: 0,
        filtro: "atardecer",
        enZona: !zona || !!dentro[0],
        habitual: true,
        mes,
      };
    }
    d = f;
  } else if (fechas.length) {
    const e = elegirMomento(ahora, undefined, fechas[0], fechas.length);
    d = e.d;
    filtro = e.momento;
  }
  const filas = filasRanking(d, filtro);
  const dentro = zona ? filas.filter((x) => x.ccaa === zona) : filas;
  return { fila: dentro[0] ?? filas[0] ?? null, d, filtro, enZona: !zona || !!dentro[0], habitual: false, mes };
}

export interface RespuestaFauna {
  lugar?: { l: LugarCerca; nivel: Nivel };
  fenomeno?: EventoNaturaleza;
}

/** Entre los fenómenos de fauna en marcha, el más cerca de su pico (de la zona si hay). */
export function fenomenosEnMarcha(
  hoy: string,
  ambitoPedido: "fauna" | "paisaje",
  zona: string | null,
): EventoNaturaleza[] {
  const md = hoy.slice(5);
  const dia = (x: string) => Date.UTC(2027, Number(x.slice(0, 2)) - 1, Number(x.slice(3, 5))) / 864e5;
  const dist = (e: EventoNaturaleza) =>
    Math.min(Math.abs(dia(e.pico) - dia(md)), 365 - Math.abs(dia(e.pico) - dia(md)));
  const todos = (cargarEventos()?.naturaleza ?? [])
    .filter((e) => ambito(e) === ambitoPedido && activoEn(e, hoy))
    .sort((a, b) => dist(a) - dist(b));
  const zonales = zona ? todos.filter((e) => e.ccaa === zona) : [];
  return zonales.length ? [...zonales, ...todos.filter((e) => !zonales.includes(e))] : todos;
}

export function respuestaFauna(plan: PlanLuz, zona: string | null, hoy: string): RespuestaFauna {
  if (zona && plan.fila && plan.enZona) {
    const lugares = lugaresCerca(plan.fila.lat, plan.fila.lon, plan.mes, 15, 100).sort(
      (a, b) => b.esperadas - a.esperadas,
    );
    if (lugares.length) {
      // es el de más especies esperadas de la zona: cuartil superior de los lugares cercanos (030j afinará la escala)
      return { lugar: { l: lugares[0], nivel: 4 } };
    }
  }
  return { fenomeno: fenomenosEnMarcha(hoy, "fauna", zona)[0] };
}

/** «Luna al 12 % · buena noche…» o nada si no aporta (cuarto: ni lo uno ni lo otro). */
export function estaNoche(hoy: string): { luna: number; texto: string } | null {
  const luna = Math.round(lunaDeLaNoche(hoy) * 100);
  if (luna <= 25) return { luna, texto: "buena noche para la Vía Láctea en sitios oscuros" };
  if (luna >= 85) return { luna, texto: "noche para paisaje nocturno con luna" };
  return null;
}
