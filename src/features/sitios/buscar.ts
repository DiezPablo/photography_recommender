// «Ir a un sitio» (spec 031a): busca por nombre, sin acentos ni mayúsculas, en los spots de Luz y los lugares de Fauna.
// Solo servidor. Un resultado lleva a su ficha; varios, a una lista de 20 con modo y provincia.
import "server-only";
import { cargarLugares } from "@/features/fauna/datos";
import { ccaaDeLugar } from "@/features/fauna/lista";
import { cargar } from "@/features/spots/datos";

export interface Sitio {
  modo: "Luz" | "Fauna";
  id: string;
  nombre: string;
  href: string;
  donde: string | null;
}

export const MAX_SITIOS = 20;

export const normalizar = (t: string) =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/** Los sitios cuyo nombre contiene el texto; antes los que empiezan por él y, a igualdad, el nombre más corto. */
export function buscarSitios(q: string): { total: number; sitios: Sitio[] } {
  const t = normalizar(q);
  if (t.length < 2) return { total: 0, sitios: [] };
  const { spots, sitios } = cargar();
  const todos: { s: Sitio; i: number }[] = [];
  const pon = (s: Sitio) => {
    const i = normalizar(s.nombre).indexOf(t);
    if (i >= 0) todos.push({ s, i });
  };
  for (const s of spots)
    pon({
      modo: "Luz",
      id: s.id,
      nombre: s.nombre,
      href: `/luz/spot/${s.id}`,
      donde: s.provincia ?? s.descubierto?.provincia ?? s.ccaa ?? null,
    });
  for (const s of sitios.values())
    pon({ modo: "Luz", id: s.id, nombre: s.nombre, href: `/luz/spot/${s.id}`, donde: s.provincia ?? s.ccaa ?? null });
  for (const l of cargarLugares())
    pon({ modo: "Fauna", id: l.id, nombre: l.n, href: `/fauna/lugar/${l.id}`, donde: null });
  todos.sort(
    (a, b) =>
      Number(a.i !== 0) - Number(b.i !== 0) ||
      a.s.nombre.length - b.s.nombre.length ||
      a.s.nombre.localeCompare(b.s.nombre, "es"),
  );
  const primeros = todos.slice(0, MAX_SITIOS).map((x) => x.s);
  // la comunidad de un lugar de fauna solo se calcula para los que se muestran
  for (const s of primeros) if (s.modo === "Fauna") s.donde = ccaaDeLugar(cargarLugares().find((l) => l.id === s.id)!);
  return { total: todos.length, sitios: primeros };
}
