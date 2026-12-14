// Lectura de los datos que publica el pipeline (solo servidor). Con BACK_URL (k3s, decisión 0042) salen de la copia
// en memoria que `sincronizar.ts` mantiene al día desde el back. Sin ella, o para lo que el back no tenga, de
// datos/*.gz (prebuild) y, en local, de public/datos (salida del pipeline).
import "server-only";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";

const COMPRIMIDOS = path.join(process.cwd(), "datos");
const LOCALES = path.join(process.cwd(), "public", "datos");

interface Memoria {
  documentos: Map<string, { version: string; valor: unknown }>;
  invalidadores: Set<() => void>;
}

// en globalThis: la instrumentación y las rutas van en paquetes distintos del mismo proceso
const global = globalThis as typeof globalThis & { __rasanteDatos?: Memoria };

export const memoria: Memoria = (global.__rasanteDatos ??= { documentos: new Map(), invalidadores: new Set() });

/** Quien guarde algo calculado a partir de los datos registra aquí cómo olvidarlo cuando cambien. */
export function alCambiarDatos(olvidar: () => void): void {
  memoria.invalidadores.add(olvidar);
}

export function leerDatos<T>(nombre: string): T | null {
  const delBack = memoria.documentos.get(nombre);
  if (delBack) return delBack.valor as T;
  const gz = path.join(COMPRIMIDOS, `${nombre}.gz`);
  if (existsSync(gz)) return JSON.parse(gunzipSync(readFileSync(gz)).toString("utf8")) as T;
  const local = path.join(LOCALES, nombre);
  return existsSync(local) ? (JSON.parse(readFileSync(local, "utf8")) as T) : null;
}
