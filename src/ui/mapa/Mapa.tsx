"use client";
// El mapa de toda la web (decisión 0037): la caja con su carga perezosa, el aviso «Cargando mapa…» y el bloque sin
// JavaScript. Cada página lo usa con `useMapaBase` (OpenStreetMap, zoom, «Nubes ahora») y le añade sus capas
// encima con los marcadores de `marcadores.ts`.
import { useHidratado } from "@/lib/almacen";
import type { MapaBase } from "@/ui/mapa/useMapaBase";

export default function Mapa({
  caja,
  listo,
  etiqueta,
  sinJs,
  className = "",
  rol = "region",
  oculto,
}: {
  /** `caja` y `listo` de `useMapaBase` */
  caja: MapaBase["caja"];
  listo: boolean;
  etiqueta: string;
  /** lo que se lee en lugar del mapa si no hay JavaScript (coordenadas, enlaces) */
  sinJs?: React.ReactNode;
  className?: string;
  /** «application» cuando el mapa es un control (elegir un punto con un toque) */
  rol?: "region" | "application";
  oculto?: boolean;
}) {
  const js = useHidratado();
  return (
    <div
      ref={caja}
      className={`mapa-caja ${className}`.trim()}
      role={rol}
      aria-label={etiqueta}
      data-listo={listo ? "si" : "no"}
      hidden={oculto}
    >
      {!listo && js && <div className="mapa-vacio">Cargando mapa…</div>}
      {sinJs && (
        <noscript>
          <div className="mapa-sin-js">{sinJs}</div>
        </noscript>
      )}
    </div>
  );
}
