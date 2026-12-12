// Solo para las pruebas E2E (spec 028c): con RASANTE_PRUEBA_NOCHE=1 se añaden a los datos unos sitios de noche sin
// previsión, de `e2e/datos-prueba/sitios-noche.json`, para que las pruebas de «Noche en este sitio» y de la lista de
// sitios tengan datos aunque los publicados aún no los traigan (ver playwright.config.ts). En producción no hace nada.
import "server-only";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

export interface SitioDePrueba {
  feature: { geometry: { coordinates: number[] }; properties: Record<string, unknown> };
  lugar: Record<string, unknown>;
  /** zonas de `dron.json` del sitio (spec 028d) */
  dron?: { estado: string; zonas: Record<string, unknown>[] };
}

export function sitiosDePrueba(): SitioDePrueba[] {
  if (process.env.RASANTE_PRUEBA_NOCHE !== "1") return [];
  // sitios de noche (028c) y sitios de paisaje sin previsión (028e)
  return ["sitios-noche.json", "sitios-paisaje.json"].flatMap((nombre) => {
    const ruta = path.join(process.cwd(), "e2e", "datos-prueba", nombre);
    return existsSync(ruta) ? (JSON.parse(readFileSync(ruta, "utf8")) as SitioDePrueba[]) : [];
  });
}
