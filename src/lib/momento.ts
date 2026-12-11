// Qué momento de /luz abre el proxy (spec 027a, decisión 0029). Función pura: recibe la hora, la cookie y la
// fecha del informe; no lee nada. La hora es la de España peninsular (Vercel corre en UTC).
import { horaSol } from "@/lib/sol";

export type MomentoSelector = "amanecer" | "atardecer" | "astro";
export const MOMENTOS_SELECTOR: MomentoSelector[] = ["amanecer", "atardecer", "astro"];
export const COOKIE_MOMENTO = "rasante_momento";

// centro peninsular: de ahí salen la salida y la puesta del sol (Canarias recibe la misma regla)
const LAT = 40.4;
const LON = -3.7;
/** Margen tras la salida o la puesta durante el que ese momento sigue siendo «el próximo». */
const MARGEN_MS = 30 * 60_000;

export function esMomentoSelector(x: string | undefined | null): x is MomentoSelector {
  return !!x && (MOMENTOS_SELECTOR as string[]).includes(x);
}

/** Fecha YYYY-MM-DD en Madrid. */
function fechaMadrid(ahora: Date): string {
  return ahora.toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
}

function diasEntre(desde: string, hasta: string): number {
  return Math.round((Date.parse(`${hasta}T12:00:00Z`) - Date.parse(`${desde}T12:00:00Z`)) / 864e5);
}

/**
 * Momento y día del informe (`d`) a los que lleva `/luz`.
 * - Con cookie: la próxima vez que toca ese momento (hoy si no ha pasado, si no mañana).
 * - Sin cookie: el próximo por la hora (antes de la salida + 30 min, amanecer; antes de la puesta + 30 min,
 *   atardecer; después, noche) de hoy.
 * `d` se cuenta desde `fechaInforme` (la primera fecha del informe); si cae fuera de `nFechas`, `d = 0`.
 */
export function elegirMomento(
  ahora: Date,
  cookie: string | undefined | null,
  fechaInforme: string,
  nFechas = 7,
): { d: number; momento: MomentoSelector } {
  const hoy = fechaMadrid(ahora);
  const salida = horaSol(hoy, LAT, LON, -0.833, true)?.getTime() ?? Date.parse(`${hoy}T06:00:00Z`);
  const puesta = horaSol(hoy, LAT, LON, -0.833, false)?.getTime() ?? Date.parse(`${hoy}T18:00:00Z`);
  const t = ahora.getTime();
  const pasado = (limite: number) => t >= limite + MARGEN_MS;

  let momento: MomentoSelector;
  let manana = false;
  if (esMomentoSelector(cookie)) {
    momento = cookie;
    manana = (momento === "amanecer" && pasado(salida)) || (momento === "atardecer" && pasado(puesta));
  } else {
    momento = !pasado(salida) ? "amanecer" : !pasado(puesta) ? "atardecer" : "astro";
  }
  const fecha = manana ? fechaMadrid(new Date(t + 864e5)) : hoy;
  const d = diasEntre(fechaInforme, fecha);
  return { d: d >= 0 && d < nFechas ? d : 0, momento };
}
