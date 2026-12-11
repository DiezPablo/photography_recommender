"use client";
// Filtro «cerca de mí» de /luz (spec 027b): lo comparten la lista y el mapa, para que el mapa resalte los mismos
// spots que la lista. Radios fijos de 25, 50 y 100 km (por defecto 100); la ubicación y la comunidad, en el navegador.
import { usePreferenciaNumero, usePreferenciaTexto } from "@/lib/almacen";
import { distanciaKm, type Ubicacion } from "@/lib/ubicacion";

export const RADIOS_CERCA = [25, 50, 100] as const;
export const RADIO_DEFECTO = 100;
export const POR_PAGINA = 60;

/** Radio y comunidad elegidos. Un radio guardado de antes (200, 400, «cualquiera») vuelve a 100 km. */
export function useFiltroCerca() {
  const [guardado, cambiarRadio] = usePreferenciaNumero("radio", RADIO_DEFECTO);
  const [ccaa, guardarCcaa] = usePreferenciaTexto("ccaa", "");
  const radio = (RADIOS_CERCA as readonly number[]).includes(guardado) ? guardado : RADIO_DEFECTO;
  return { radio, cambiarRadio, ccaa, guardarCcaa };
}

export function filtrar<T extends { lat: number; lon: number; ccaa?: string | null }>(
  base: T[],
  ubic: Ubicacion | null,
  radio: number,
  ccaa: string,
): (T & { km: number | null })[] {
  return base
    .map((f) => ({ ...f, km: ubic ? distanciaKm(ubic, f) : null }))
    .filter((f) => (f.km === null || f.km <= radio) && (!ccaa || f.ccaa === ccaa));
}
