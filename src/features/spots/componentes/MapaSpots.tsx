"use client";
// Mapa de spots: los destacados con su nota y, en la portada, el resto como puntos ligeros (canvas). En la
// ficha, un spot con las direcciones del sol, la Vía Láctea y la vista.
import type { LayerGroup } from "leaflet";
import { useEffect, useMemo, useRef, useState } from "react";
import { escalaHabitual, escalaNota, type Nivel } from "@/features/escala";
import { filtrar, ordenar, POR_PAGINA, useFiltroCerca } from "@/features/spots/filtro";
import { NOMBRE_CORTO } from "@/features/spots/modelo";
import { useUbicacion } from "@/lib/ubicacion";
import { useHidratado } from "@/lib/almacen";
import { TRAZO_DASH, type Trazo } from "@/ui/mapa/trazos";
import { colorCss, escaparHtml as esc, useMapaBase } from "@/ui/mapa/useMapaBase";

export interface PuntoMapa {
  id: string;
  nombre: string;
  lat: number;
  lon: number;
  nota?: number;
  /** en «lo habitual» no hay nota (es el porcentaje entre 10): este texto («38 %») va en su lugar */
  cifra?: string;
  /** sitio sin previsión (spec 028): marcador hueco, sin nivel */
  sinPrevision?: boolean;
  texto?: string;
  /** solo en el JSON del ranking: para seguir el filtro por comunidad */
  ccaa?: string | null;
  momento?: keyof typeof NOMBRE_CORTO;
  hora?: string;
}

/** La nota o, en «lo habitual», el porcentaje, para el globo del mapa. */
function valor(p: PuntoMapa): string {
  if (p.cifra) return ` · ${esc(p.cifra)} de los días`;
  return p.nota !== undefined ? ` · ${p.nota.toFixed(1)}/10` : "";
}

/** Peldaño del marcador (los mismos umbrales que la `Escala`); sin valor, sin peldaño. */
function nivelDe(p: PuntoMapa): Nivel | null {
  if (p.sinPrevision || p.nota === undefined) return null;
  return (p.cifra ? escalaHabitual(p.nota * 10) : escalaNota(p.nota)).nivel;
}

export interface LineaMapa {
  azimut: number;
  km: number;
  color: string; // variable CSS, p. ej. "var(--sol)"
  etiqueta: string;
  /** cada línea con su trazo (la leyenda dibuja el mismo) */
  trazo: Trazo;
}

function destino(lat: number, lon: number, az: number, km: number): [number, number] {
  const r = Math.PI / 180;
  const d = km / 6371;
  const b = az * r;
  const la1 = lat * r;
  const lo1 = lon * r;
  const la2 = Math.asin(Math.sin(la1) * Math.cos(d) + Math.cos(la1) * Math.sin(d) * Math.cos(b));
  const lo2 = lo1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(la1), Math.cos(d) - Math.sin(la1) * Math.sin(la2));
  return [la2 / r, lo2 / r];
}

// Constante (no `[]` en los parámetros): un array nuevo en cada render volvería a disparar el pintado, que
// mueve el mapa, que vuelve a renderizar… y la página nunca terminaría de navegar.
const SIN_LINEAS: LineaMapa[] = [];

export default function MapaSpots({
  puntos,
  lineas = SIN_LINEAS,
  zoom,
  enlazar = true,
  etiqueta = "Mapa de spots",
  urlTodos,
  satelite = true,
}: {
  /** con urlTodos, JSON con el resto de spots: se dibujan como puntos ligeros (canvas) */
  urlTodos?: string;
  puntos: PuntoMapa[];
  lineas?: LineaMapa[];
  zoom?: number;
  enlazar?: boolean;
  etiqueta?: string;
  /** la capa «Nubes ahora» (meteo): false en los sitios sin previsión */
  satelite?: boolean;
}) {
  const { caja, mapa, leaflet, listo, tema, nuevaCapa } = useMapaBase({ scrollWheelZoom: enlazar }, "osm", satelite);
  const ubic = useUbicacion();
  const capa = useRef<LayerGroup | null>(null);
  const [todos, setTodos] = useState<PuntoMapa[]>([]);
  const { radio, ccaa, orden } = useFiltroCerca();
  const js = useHidratado();
  // Con ubicación o comunidad elegidas, el mapa resalta los mismos spots que la lista (spec 027b)
  const seguir = !!urlTodos && enlazar && todos.length > 0 && (!!ubic || !!ccaa);
  const resaltados = useMemo(() => {
    if (!seguir) return puntos;
    const spots = ordenar(filtrar(todos, ubic, radio, ccaa), ubic ? orden : "nota")
      .slice(0, POR_PAGINA)
      .map((p) => ({
        ...p,
        texto: p.momento && p.hora ? `${NOMBRE_CORTO[p.momento]} · ${p.hora}` : undefined,
      }));
    // los sitios de noche sin previsión (marcador hueco, spec 028c) siguen el mismo filtro de distancia
    const huecos = filtrar(
      puntos.filter((p) => p.sinPrevision),
      ubic,
      radio,
      "",
    );
    return [...spots, ...huecos];
  }, [seguir, puntos, todos, ubic, radio, ccaa, orden]);

  useEffect(() => {
    if (!urlTodos) return;
    fetch(urlTodos)
      .then((r) => (r.ok ? r.json() : []))
      .then(setTodos)
      .catch(() => setTodos([]));
  }, [urlTodos]);

  // Pintar puntos, líneas y ubicación
  useEffect(() => {
    if (!listo || !mapa.current || !leaflet.current) return;
    const L = leaflet.current;
    const m = mapa.current;
    capa.current ??= nuevaCapa();
    const g = capa.current;
    g.clearLayers();
    const limites: [number, number][] = [];
    if (todos.length) {
      // el resto de spots: círculos en canvas (miles de puntos sin ralentizar el móvil)
      const lienzo = L.canvas({ padding: 0.3 });
      const destacados = new Set(resaltados.map((p) => p.id));
      for (const p of todos) {
        if (destacados.has(p.id)) continue;
        L.circleMarker([p.lat, p.lon], {
          renderer: lienzo,
          radius: 4,
          weight: 1,
          color: colorCss("var(--superficie)"),
          fillColor: colorCss(`var(--${nivelDe(p) ? `nivel-${nivelDe(p)}` : "texto-3"})`),
          fillOpacity: 0.9,
        })
          .bindPopup(
            `<strong>${esc(p.nombre)}</strong>${valor(p)}` +
              `<br><a href="/luz/spot/${encodeURIComponent(p.id)}">Ver ficha →</a>`,
          )
          .addTo(g);
      }
    }
    resaltados.forEach((p, i) => {
      for (const l of lineas) {
        const fin = destino(p.lat, p.lon, l.azimut, l.km);
        L.polyline([[p.lat, p.lon], fin], {
          color: colorCss(l.color),
          weight: 3,
          opacity: 0.9,
          dashArray: TRAZO_DASH[l.trazo],
          lineCap: "round",
        })
          .bindTooltip(l.etiqueta, { sticky: true })
          .addTo(g);
        limites.push(fin);
      }
      // El marcador lleva el número de su fila en la lista (spec 030d); los sitios sin previsión, huecos
      const nivel = nivelDe(p);
      const numero = enlazar && puntos.length > 1 && !p.sinPrevision ? String(i + 1) : "";
      const lado = enlazar ? 28 : 30;
      const clase = p.sinPrevision ? "hueco" : nivel ? `n-${nivel}` : "neutro";
      const icono = L.divIcon({
        className: "",
        html: `<div data-spot="${esc(p.id)}" class="marcador ${clase}" style="width:${lado}px;height:${lado}px">${numero}</div>`,
        iconSize: [lado, lado],
        iconAnchor: [lado / 2, lado / 2],
      });
      const mk = L.marker([p.lat, p.lon], {
        icon: icono,
        title: p.nombre,
        alt: p.nombre,
        zIndexOffset: Math.round((p.nota ?? 0) * 100),
      }).addTo(g);
      if (enlazar) {
        mk.bindPopup(
          `<strong>${esc(p.nombre)}</strong>${valor(p)}` +
            `${p.texto ? `<br>${esc(p.texto)}` : ""}<br><a href="/luz/spot/${encodeURIComponent(p.id)}">Ver ficha →</a>`,
        );
      }
      limites.push([p.lat, p.lon]);
    });
    if (ubic) {
      L.circleMarker([ubic.lat, ubic.lon], {
        radius: 7,
        color: colorCss("var(--superficie)"),
        weight: 2,
        fillColor: colorCss("var(--texto)"),
        fillOpacity: 1,
      })
        .bindTooltip("Tu ubicación")
        .addTo(g);
    }
    if (ubic && enlazar && urlTodos) {
      // el radio elegido, dibujado y encuadrado
      L.circle([ubic.lat, ubic.lon], {
        radius: radio * 1000,
        color: colorCss("var(--texto)"),
        weight: 1.5,
        dashArray: "6 6",
        fillOpacity: 0.04,
        interactive: false,
      }).addTo(g);
      // los límites se calculan sin proyectar: el mapa aún no tiene vista y `circulo.getBounds()` fallaría
      m.fitBounds(L.latLng(ubic.lat, ubic.lon).toBounds(radio * 2000), { padding: [12, 12] });
    } else if (zoom && puntos.length === 1 && !lineas.length) m.setView([puntos[0].lat, puntos[0].lon], zoom);
    else if (limites.length) {
      // Con Canarias dentro el encuadre se aleja hasta Francia y Marruecos: se encuadra la península
      const peninsula = limites.filter(([la]) => la > 34);
      const encuadre = urlTodos && peninsula.length ? peninsula : limites;
      m.fitBounds(L.latLngBounds(encuadre), { padding: [28, 28], maxZoom: zoom ?? 13 });
    } else m.setView([40.8, -3.9], 9);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo, puntos, resaltados, radio, lineas, ubic, zoom, enlazar, tema, todos, urlTodos]);

  return (
    <div ref={caja} className="mapa-caja" role="region" aria-label={etiqueta} data-listo={listo ? "si" : "no"}>
      {!listo && js && <div className="mapa-vacio">Cargando mapa…</div>}
      <noscript>
        <div className="mapa-sin-js">
          {puntos.length === 1 ? (
            <>
              <p>
                El mapa necesita JavaScript. Coordenadas de {puntos[0].nombre}:{" "}
                <span className="dato-mono">
                  {puntos[0].lat.toFixed(5)}, {puntos[0].lon.toFixed(5)}
                </span>
              </p>
              <p>
                <a
                  href={`https://www.openstreetmap.org/?mlat=${puntos[0].lat}&mlon=${puntos[0].lon}#map=14/${puntos[0].lat}/${puntos[0].lon}`}
                >
                  Verlo en OpenStreetMap ↗
                </a>{" "}
                <a href={`https://www.google.com/maps/search/?api=1&query=${puntos[0].lat},${puntos[0].lon}`}>
                  Verlo en Google Maps ↗
                </a>
              </p>
            </>
          ) : (
            <p>
              El mapa necesita JavaScript. La lista tiene los mismos spots, cada uno con su ficha y sus coordenadas.
            </p>
          )}
        </div>
      </noscript>
    </div>
  );
}
