"use client";
// Base común de los mapas: Leaflet se carga después de pintar la página (import dinámico), así que el
// contenido se usa sin esperar al mapa ni descargar Leaflet si no hay JavaScript.
import type { LayerGroup, Map as LMap, MapOptions } from "leaflet";
import { useEffect, useRef, useState } from "react";
import { controlSatelite } from "@/ui/mapa/satelite";

export type Leaflet = typeof import("leaflet");

export interface MapaBase {
  /** contenedor donde se monta el mapa */
  caja: React.RefObject<HTMLDivElement | null>;
  mapa: React.RefObject<LMap | null>;
  /** el módulo de Leaflet, ya cargado (null hasta que el mapa está listo) */
  leaflet: React.RefObject<Leaflet | null>;
  listo: boolean;
  /** cambia al cambiar de tema: los colores salen de variables CSS y hay que repintar */
  tema: number;
  /** cambia cada vez que el usuario mueve o acerca el mapa */
  vista: number;
  /** crea una capa nueva sobre el mapa (en el orden de llamada) */
  nuevaCapa: () => LayerGroup;
}

/** Mapa de fondo: «osm» (OpenStreetMap estándar) o «ign» (Mapa Topográfico Nacional del IGN, solo España, con
 * OpenStreetMap debajo para lo que queda fuera). */
export type Fondo = "osm" | "ign";

const IGN_MTN =
  "https://www.ign.es/wmts/mapa-raster?layer=MTN&style=default&tilematrixset=GoogleMapsCompatible&Service=WMTS&Request=GetTile&Version=1.0.0&Format=image/jpeg&TileMatrix={z}&TileCol={x}&TileRow={y}";

export function useMapaBase(opciones: MapOptions = {}, fondo: Fondo = "osm", satelite = true): MapaBase {
  const caja = useRef<HTMLDivElement>(null);
  const mapa = useRef<LMap | null>(null);
  const leaflet = useRef<Leaflet | null>(null);
  const [listo, setListo] = useState(false);
  const [tema, setTema] = useState(0);
  const [vista, setVista] = useState(0);

  useEffect(() => {
    let cancelado = false;
    const iniciar = async () => {
      const L = (await import("leaflet")).default;
      if (cancelado || !caja.current || mapa.current) return;
      const m = L.map(caja.current, { zoomControl: true, attributionControl: true, ...opciones });
      // Teselas estándar de OSM (CARTO ya pide clave); en los temas oscuros se tiñen con CSS
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        className: "capa-base",
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(m);
      // el MTN del IGN (WMTS público, CC BY 4.0) encima, recortado a España
      if (fondo === "ign")
        L.tileLayer(IGN_MTN, {
          maxZoom: 18,
          minZoom: 5,
          bounds: L.latLngBounds([27.4, -18.5], [44, 4.6]),
          className: "capa-base capa-ign",
          attribution: 'Mapa: <a href="https://www.ign.es">IGN</a> (CC BY 4.0)',
        }).addTo(m);
      // sin la bandera de colores del prefijo (rompería el modo noche)
      m.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
      m.on("moveend", () => setVista((v) => v + 1));
      // la capa «Nubes ahora» es meteo: los sitios sin previsión no la llevan (spec 028c)
      if (satelite) controlSatelite(L, m);
      leaflet.current = L;
      mapa.current = m;
      // un mapa plegable que se abre pide recalcular el tamaño
      plegable = caja.current.closest("details");
      plegable?.addEventListener("toggle", alAbrir);
      setListo(true);
    };
    // Teselas y Leaflet solo al entrar el mapa en pantalla (spec 030d): un mapa por debajo de la lista no gasta datos
    let plegable: HTMLDetailsElement | null = null;
    const alAbrir = () => mapa.current?.invalidateSize();
    let vigia: IntersectionObserver | null = null;
    if (typeof IntersectionObserver === "undefined") void iniciar();
    else {
      vigia = new IntersectionObserver(
        (entradas) => {
          if (!entradas.some((e) => e.isIntersecting)) return;
          vigia?.disconnect();
          void iniciar();
        },
        { rootMargin: "200px" },
      );
      if (caja.current) vigia.observe(caja.current);
    }
    const alCambiarTema = () => setTema((t) => t + 1);
    window.addEventListener("tema", alCambiarTema);
    return () => {
      cancelado = true;
      vigia?.disconnect();
      plegable?.removeEventListener("toggle", alAbrir);
      window.removeEventListener("tema", alCambiarTema);
      mapa.current?.remove();
      mapa.current = null;
    };
    // las opciones solo cuentan al crear el mapa
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const nuevaCapa = () => leaflet.current!.layerGroup().addTo(mapa.current!);
  return { caja, mapa, leaflet, listo, tema, vista, nuevaCapa };
}

/** Color de una variable CSS («var(--sol)» → «#e3a020»): Leaflet pinta en canvas y no entiende variables. */
export function colorCss(v: string): string {
  const m = v.match(/^var\((--[\w-]+)\)$/);
  return m ? getComputedStyle(document.documentElement).getPropertyValue(m[1]).trim() || "#888" : v;
}

export function escaparHtml(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}
