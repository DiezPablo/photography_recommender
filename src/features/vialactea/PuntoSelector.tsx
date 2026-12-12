"use client";
// Elegir el punto de /luz/via-lactea (spec 029b): un formulario GET con las coordenadas (funciona sin JavaScript) y,
// con JavaScript, un mapa donde un clic elige el punto y «Usar mi ubicación».
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { leerPunto } from "@/features/alinear/alinear";
import { pedirUbicacion } from "@/lib/ubicacion";
import type { Marker } from "leaflet";
import Mapa from "@/ui/mapa/Mapa";
import { iconoElegido } from "@/ui/mapa/marcadores";
import { useMapaBase } from "@/ui/mapa/useMapaBase";

export default function PuntoSelector({ punto, spot }: { punto: string; spot?: string }) {
  const form = useRef<HTMLFormElement>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const marca = useRef<Marker | null>(null);
  // false en el servidor y al hidratar, true ya en el navegador: sin JavaScript no hay mapa ni «Usar mi ubicación»
  const activo = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [aviso, setAviso] = useState("");
  const base = useMapaBase({ center: [39.9, -3.7], zoom: 5, scrollWheelZoom: false });
  const { caja, mapa, leaflet, listo } = base;

  const enviar = (lat: number, lon: number) => {
    if (!entrada.current || !form.current) return;
    entrada.current.value = `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
    form.current.requestSubmit();
  };

  useEffect(() => {
    if (!listo || !mapa.current || !leaflet.current) return;
    const m = mapa.current;
    const L = leaflet.current;
    m.invalidateSize();
    const p = leerPunto(punto);
    if (p) {
      marca.current = L.marker([p.lat, p.lon], {
        icon: iconoElegido(L, { clave: { atributo: "punto", valor: "elegido" } }),
        title: "Punto elegido",
        alt: "Punto elegido",
        keyboard: false,
      }).addTo(m);
      m.setView([p.lat, p.lon], 8);
    }
    const alClic = (e: { latlng: { lat: number; lng: number } }) => enviar(e.latlng.lat, e.latlng.lng);
    m.on("click", alClic);
    return () => {
      m.off("click", alClic);
      marca.current?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo, punto]);

  return (
    <>
      <form
        ref={form}
        action="/luz/via-lactea"
        method="get"
        className="consulta via-formulario"
        aria-label="Elegir el punto"
      >
        <label>
          <span>Dónde estás (latitud, longitud)</span>
          <input
            ref={entrada}
            name="punto"
            defaultValue={punto}
            placeholder="28.4553, -17.8434"
            required
            inputMode="decimal"
          />
        </label>
        {spot && <input type="hidden" name="spot" value={spot} />}
        <p className="consulta-acciones">
          <button type="submit" className="boton boton-principal">
            Ver cómo se ve aquí
          </button>
          {activo && (
            <button
              type="button"
              className="boton"
              onClick={async () => {
                setAviso("Buscando tu ubicación…");
                const r = await pedirUbicacion();
                if (r.ok) enviar(r.ubic.lat, r.ubic.lon);
                else setAviso(r.error);
              }}
            >
              ⌖ Usar mi ubicación
            </button>
          )}
        </p>
        {aviso && (
          <p className="nota-pie" role="status">
            {aviso}
          </p>
        )}
      </form>
      <Mapa
        caja={caja}
        listo={listo}
        className="via-mapa"
        rol="application"
        etiqueta="Mapa: toca un punto para elegirlo"
        oculto={!activo}
      />
    </>
  );
}
