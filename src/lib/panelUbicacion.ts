"use client";
// Estado del panel de «Cerca de mí» (spec 032i). Vive fuera de React para que el botón de la cabecera y el panel (que
// va en el flujo de la página, no en la cabecera) lo compartan. Nace cerrado en cada carga y se cierra al navegar.
import { useSyncExternalStore } from "react";

export type EstadoPanel = { estado: string; formulario: boolean; denegada: boolean };

const CERRADO: EstadoPanel = { estado: "", formulario: false, denegada: false };
let actual = CERRADO;
const oyentes = new Set<() => void>();

function poner(e: EstadoPanel) {
  actual = e;
  oyentes.forEach((o) => o());
}

export const abrirPanel = (e: Partial<EstadoPanel>) => poner({ ...CERRADO, ...e });
export const cerrarPanel = () => {
  if (actual !== CERRADO) poner(CERRADO);
};
export const panelAbierto = (e: EstadoPanel) => !!(e.estado || e.formulario);

export function usePanelUbicacion(): EstadoPanel {
  return useSyncExternalStore(
    (o) => {
      oyentes.add(o);
      return () => oyentes.delete(o);
    },
    () => actual,
    () => CERRADO,
  );
}
