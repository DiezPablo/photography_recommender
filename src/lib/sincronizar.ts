// Trae del back los documentos que hayan cambiado, al arrancar y cada minuto (decisión 0042). Si el back no responde
// se sigue con lo que ya haya.
import "server-only";
import { memoria } from "@/lib/datos";

const CADA_MS = 60_000;

async function pedir<T>(url: string): Promise<T> {
  const r = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(30_000) });
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return (await r.json()) as T;
}

async function sincronizar(back: string): Promise<void> {
  const versiones = await pedir<Record<string, string>>(`${back}/documentos`);
  let cambios = 0;
  for (const [nombre, version] of Object.entries(versiones)) {
    if (memoria.documentos.get(nombre)?.version === version) continue;
    const valor = await pedir<unknown>(`${back}/documentos/${nombre}`);
    memoria.documentos.set(nombre, { version, valor });
    cambios++;
  }
  if (!cambios) return;
  for (const olvidar of memoria.invalidadores) olvidar();
  console.log(`datos: ${cambios} documentos actualizados desde el back`);
}

export async function arrancarSincronizacion(back: string): Promise<void> {
  const intentar = () => sincronizar(back).catch((e: unknown) => console.warn("datos: back no disponible", e));
  await intentar();
  setInterval(intentar, CADA_MS).unref();
}
