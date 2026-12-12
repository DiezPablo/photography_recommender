// La agenda de un mes: los eventos de naturaleza por fecha de inicio, agrupados por semana (lunes a domingo).
// Los que ya estaban en marcha al empezar el mes van primero, en «Ya en marcha». Lógica pura (sin servidor).
import { type EventoNaturaleza, mesDe } from "@/features/eventos/modelo";

export interface ItemAgenda {
  evento: EventoNaturaleza;
  /** AAAA-MM-DD en que entra en la agenda del mes (su inicio, o el día 1 si ya estaba en marcha) */
  fecha: string;
  /** empezó antes de este mes */
  enMarcha: boolean;
}

export interface GrupoAgenda {
  /** «ya» para los que están en marcha; si no, el lunes de la semana (AAAA-MM-DD) */
  clave: string;
  titulo: string;
  items: ItemAgenda[];
}

const dia = (f: string) => new Date(`${f}T12:00:00Z`);
const MES_LARGO = (d: Date) => d.toLocaleDateString("es-ES", { month: "long", timeZone: "UTC" });

function lunesDe(f: string): string {
  const d = dia(f);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

/** «Semana del 12 al 18 de octubre» (con los dos meses si cruza de mes). */
export function tituloSemana(lunes: string): string {
  const a = dia(lunes);
  const b = dia(lunes);
  b.setUTCDate(b.getUTCDate() + 6);
  const mismoMes = a.getUTCMonth() === b.getUTCMonth();
  return mismoMes
    ? `Semana del ${a.getUTCDate()} al ${b.getUTCDate()} de ${MES_LARGO(b)}`
    : `Semana del ${a.getUTCDate()} de ${MES_LARGO(a)} al ${b.getUTCDate()} de ${MES_LARGO(b)}`;
}

/** Eventos activos en el mes (0-11) del año dado, por fecha; dentro de un día, por nombre. */
export function agendaDelMes(eventos: EventoNaturaleza[], mes: number, ano: number): GrupoAgenda[] {
  const mm = String(mes + 1).padStart(2, "0");
  const items: ItemAgenda[] = eventos
    .map((evento) => {
      const empiezaAqui = mesDe(evento.desde) === mes;
      return {
        evento,
        enMarcha: !empiezaAqui,
        fecha: empiezaAqui ? `${ano}-${evento.desde}` : `${ano}-${mm}-01`,
      };
    })
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.evento.nombre.localeCompare(b.evento.nombre));
  const grupos: GrupoAgenda[] = [];
  const enMarcha = items.filter((i) => i.enMarcha);
  if (enMarcha.length) grupos.push({ clave: "ya", titulo: "Ya en marcha", items: enMarcha });
  for (const i of items.filter((x) => !x.enMarcha)) {
    const clave = lunesDe(i.fecha);
    const g = grupos.find((x) => x.clave === clave);
    if (g) g.items.push(i);
    else grupos.push({ clave, titulo: tituloSemana(clave), items: [i] });
  }
  return grupos;
}
