// Lógica de la tarjeta de cada momento en la ficha (spec 027d): mejor momento, previsión y estado de cada factor.
import { horaLocal, horaSol, zonaHoraria } from "@/lib/sol";
import { comaTexto } from "@/lib/formato";
import { type Dia, type Factor, type Momento, MESES, type NotaMomento } from "@/features/spots/modelo";

export type Estado = "bien" | "regular" | "mal";

export const TEXTO_ESTADO: Record<Estado, string> = { bien: "A favor", regular: "Regular", mal: "En contra" };
const RECUENTO: Record<Estado, string> = { mal: "en contra", regular: "regular", bien: "a favor" };
const ORDEN: Estado[] = ["mal", "regular", "bien"];

/** El estado que trae el factor (027c) o, si no lo trae, el que sale del signo de los puntos (0030). */
export function estadoDe(f: Factor): Estado {
  if (f.estado === "bien" || f.estado === "regular" || f.estado === "mal") return f.estado;
  if (f.puntos >= 0.3) return "bien";
  if (f.puntos <= -0.3) return "mal";
  return "regular";
}

export interface FactorLista {
  factor: Factor;
  estado: Estado;
}

/** Los factores sin la base, ordenados ✗, ~, ✓ y, dentro de cada grupo, por |puntos| de mayor a menor. */
export function listaPorQue(n: NotaMomento): FactorLista[] {
  return n.desglose
    .slice(1)
    .map((factor) => ({ factor, estado: estadoDe(factor) }))
    .sort(
      (a, b) =>
        ORDEN.indexOf(a.estado) - ORDEN.indexOf(b.estado) || Math.abs(b.factor.puntos) - Math.abs(a.factor.puntos),
    );
}

/** «2 en contra · 1 regular · 5 a favor» (omite los grupos a cero). */
export function recuento(lista: FactorLista[]): string {
  return ORDEN.map((e) => [lista.filter((x) => x.estado === e).length, RECUENTO[e]] as const)
    .filter(([n]) => n > 0)
    .map(([n, t]) => `${n} ${t}`)
    .join(" · ");
}

export interface MejorMomento {
  ini: string;
  fin: string;
  /** «asoma tras el relieve a las 18:05» */
  relieve: string | null;
}

/**
 * Amanecer: el sol de −3° a +1° de altura; atardecer: de +1° a −3°; noche: la mejor ventana de 3 h del modelo.
 * Niebla y luna no lo tienen. null si no se puede calcular.
 */
export function mejorMomento(
  dia: Dia,
  momento: Momento,
  n: NotaMomento,
  lat: number,
  lon: number,
): MejorMomento | null {
  if (momento === "astro") {
    const v = n.modelo?.ventana;
    if (!Array.isArray(v) || typeof v[0] !== "string" || typeof v[1] !== "string") return null;
    return { ini: v[0], fin: v[1], relieve: null };
  }
  if (momento !== "amanecer" && momento !== "atardecer") return null;
  const manana = momento === "amanecer";
  const a = horaSol(dia.fecha, lat, lon, manana ? -3 : 1, manana);
  const b = horaSol(dia.fecha, lat, lon, manana ? 1 : -3, manana);
  if (!a || !b) return null;
  const rel = manana ? dia.sol.amanecer_relieve : dia.sol.atardecer_relieve;
  const libre = manana ? dia.sol.amanecer : dia.sol.atardecer;
  return {
    ini: horaLocal(a, lon),
    fin: horaLocal(b, lon),
    relieve: rel && rel !== libre ? `${manana ? "asoma" : "se oculta"} tras el relieve a las ${rel}` : null,
  };
}

/** «Previsión de las 06:40», o «Previsión del 10 dic, 17:20» si no es de la fecha del primer día. null sin `generado`. */
export function textoPrevision(
  generado: string | undefined,
  primeraFecha: string | undefined,
  lon: number,
): string | null {
  if (!generado) return null;
  const t = new Date(generado);
  if (Number.isNaN(t.getTime())) return null;
  const hora = horaLocal(t, lon);
  const fecha = t.toLocaleDateString("sv-SE", { timeZone: zonaHoraria(lon) });
  if (!primeraFecha || fecha === primeraFecha) return `Previsión de las ${hora}`;
  const [, m, d] = fecha.split("-").map(Number);
  return `Previsión del ${d} ${MESES[m - 1]}, ${hora}`;
}

export interface FilaPorQue {
  estado: Estado;
  /** «A favor», «Regular» o «En contra»: el texto oculto que lee un lector de pantalla */
  textoEstado: string;
  nombre: string;
  /** solo si el factor trae nombre y valor (027c); si no, el nombre es el `texto` y no hay valor */
  valor: string | null;
}

/** Lo que pinta cada fila de «Por qué esta nota». */
export function filasPorQue(n: NotaMomento): FilaPorQue[] {
  return listaPorQue(n).map(({ factor: f, estado }) => ({
    estado,
    textoEstado: TEXTO_ESTADO[estado],
    nombre: comaTexto(f.nombre ?? f.texto),
    valor: f.nombre && f.valor ? f.valor : null,
  }));
}
