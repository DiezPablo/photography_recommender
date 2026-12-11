// Lo que cuenta /luz/noche (spec 030g): la luna y la noche cerrada de hoy (centro peninsular) y las tres próximas noches
// señaladas del cielo. Solo servidor.
import "server-only";
import { Body, MakeTime, Observer, SearchRiseSet } from "astronomy-engine";
import { cargarEventos, fechaCorta } from "@/features/eventos/datos";
import { detalle } from "@/features/vialactea/noches";
import { lunaDeLaNoche } from "@/lib/luna";
import { MESES } from "@/lib/fechas";

const LAT = 40.4168;
const LON = -3.7038;
const TZ = "Europe/Madrid";
const hhmm = (t: Date) => t.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: TZ });

/** «Luna al 12 %, sale a las 05:40 · noche cerrada de 19:10 a 06:20» */
export function resumenNoche(hoy: string): string {
  const luna = Math.round(lunaDeLaNoche(hoy) * 100);
  const sale = SearchRiseSet(Body.Moon, new Observer(LAT, LON, 650), +1, MakeTime(new Date(`${hoy}T12:00:00Z`)), 1);
  const d = detalle(LAT, LON, hoy, TZ, null);
  const partes = [`Luna al ${luna} %${sale ? `, sale a las ${hhmm(sale.date)}` : ""}`];
  partes.push(d.cerrada ? `noche cerrada de ${hhmm(d.cerrada.ini)} a ${hhmm(d.cerrada.fin)}` : "sin noche cerrada");
  return partes.join(" · ");
}

export interface NocheSenalada {
  fecha: string;
  texto: string;
  /** la ficha del evento no existe para cielo: va al calendario de su mes */
  href: string;
}

/** Los tres siguientes eventos de cielo (meteoros, eclipses, luna nueva) desde `hoy`. */
export function proximasNoches(hoy: string, n = 3): NocheSenalada[] {
  const e = cargarEventos();
  if (!e) return [];
  const mes = (f: string) => `/luz/calendario/${MESES[Number(f.slice(5, 7)) - 1]}`;
  const todos: NocheSenalada[] = [
    ...e.meteoros.map((m) => ({
      fecha: m.noche,
      texto: `${m.nombre}, ${m.calidad === "mala" ? "con luna" : "sin luna que moleste"}`,
      href: mes(m.noche),
    })),
    ...e.eclipses.map((x) => ({ fecha: x.fecha, texto: x.nombre, href: mes(x.fecha) })),
    ...e.luna
      .filter((l) => l.fase === "nueva")
      .map((l) => ({ fecha: l.fecha, texto: "Luna nueva: noche más oscura", href: mes(l.fecha) })),
  ];
  return todos
    .filter((x) => x.fecha >= hoy)
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .slice(0, n)
    .map((x) => ({ ...x, texto: `${fechaCorta(x.fecha.slice(5))} · ${x.texto}` }));
}
