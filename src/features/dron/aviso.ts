// Aviso de espacio protegido en un sitio de noche (spec 028d): sale de las zonas que `dron.json` ya calcula (AEMA:
// espacios protegidos y Red Natura 2000), sin fuente nueva. Un solo aviso por sitio, el de la figura más restrictiva:
// parque nacional > espacio protegido > Natura 2000.
import type { ZonaDron } from "@/features/dron/datos";

export interface AvisoProtegido {
  nombre: string;
  figura: string;
}

type Zona = Pick<ZonaDron, "capa" | "nivel" | "nombre">;

function rango(z: Zona): number {
  if (z.capa === "protegido") return z.nivel === "no" ? 0 : 1; // en los parques nacionales el nivel es «no»
  if (z.capa === "natura") return 2;
  return 3;
}

export function avisoProtegido(zonas: Zona[]): AvisoProtegido | null {
  const z = zonas.filter((x) => rango(x) < 3 && x.nombre).sort((a, b) => rango(a) - rango(b))[0];
  if (!z) return null;
  const r = rango(z);
  const figura = r === 0 ? "parque nacional" : r === 1 ? "espacio protegido" : "Red Natura 2000";
  return { nombre: z.nombre!.replace(/^Parque Nacional\s+/i, ""), figura };
}
