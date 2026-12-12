"use client";
import Mapa, { type LineaMapa, type PuntoMapa } from "@/features/spots/componentes/MapaSpots";

export default function MapaSpot({
  punto,
  lineas,
  satelite = true,
}: {
  punto: PuntoMapa;
  lineas: LineaMapa[];
  /** false en los sitios sin previsión: sin la capa «Nubes ahora» */
  satelite?: boolean;
}) {
  return (
    <Mapa
      puntos={[punto]}
      lineas={lineas}
      zoom={12}
      enlazar={false}
      etiqueta={`Mapa de ${punto.nombre}`}
      satelite={satelite}
    />
  );
}
