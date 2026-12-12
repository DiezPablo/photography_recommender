"use client";
// El mapa de «Dónde ir» en fauna (spec 031b): los lugares de la lista numerados igual que sus filas (`data-lugar`),
// con el peldaño de la escala del mes. Es el mapa común de la web (decisión 0037).
import type { LayerGroup } from "leaflet";
import { useEffect, useRef } from "react";
import type { Nivel } from "@/features/escala";
import Mapa from "@/ui/mapa/Mapa";
import { iconoNumerado } from "@/ui/mapa/marcadores";
import { escaparHtml as esc, useMapaBase } from "@/ui/mapa/useMapaBase";

export interface LugarMapa {
  id: string;
  nombre: string;
  tipo: string;
  lat: number;
  lon: number;
  nivel: Nivel;
}

export default function MapaLugares({ lugares }: { lugares: LugarMapa[] }) {
  const base = useMapaBase({ scrollWheelZoom: true });
  const { caja, mapa, leaflet, listo, nuevaCapa } = base;
  const capa = useRef<LayerGroup | null>(null);

  useEffect(() => {
    if (!listo || !mapa.current || !leaflet.current) return;
    const L = leaflet.current;
    capa.current ??= nuevaCapa();
    const g = capa.current;
    g.clearLayers();
    lugares.forEach((l, i) => {
      L.marker([l.lat, l.lon], {
        icon: iconoNumerado(L, {
          clave: { atributo: "lugar", valor: l.id },
          numero: String(i + 1).padStart(2, "0"),
          nivel: l.nivel,
        }),
        title: l.nombre,
        alt: l.nombre,
        zIndexOffset: (lugares.length - i) * 10,
      })
        .bindPopup(
          `<strong>${esc(l.nombre)}</strong><br>${esc(l.tipo)}<br><a href="/fauna/lugar/${encodeURIComponent(l.id)}">Ficha del lugar →</a>`,
        )
        .addTo(g);
    });
    // sin animación: si se cambia de filtro a mitad de zoom, Leaflet falla al desmontar animándose
    // con Canarias el encuadre se aleja hasta Marruecos: se encuadra la península
    const puntos = lugares.map((l) => [l.lat, l.lon] as [number, number]);
    const peninsula = puntos.filter(([la]) => la > 34);
    if (lugares.length)
      mapa.current.fitBounds(L.latLngBounds(peninsula.length ? peninsula : puntos), {
        padding: [28, 28],
        maxZoom: 11,
        animate: false,
      });
    else mapa.current.setView([40.2, -3.7], 5, { animate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo, lugares]);

  return (
    <Mapa
      caja={caja}
      listo={listo}
      etiqueta="Mapa de los lugares de la lista"
      sinJs={<p>El mapa necesita JavaScript. La lista tiene los mismos lugares, cada uno con su ficha.</p>}
    />
  );
}
