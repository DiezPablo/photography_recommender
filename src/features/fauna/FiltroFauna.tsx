"use client";
// Filtro de zona de «Dónde ir» en fauna (spec 030j). Sin JavaScript: el formulario de comunidad de `FiltroZona` (GET a
// /fauna, el proxy recuerda la comunidad). Con JavaScript: cambiar de comunidad recarga la lista, y «Cerca de mí» pide
// la ubicación y lleva a /fauna?cerca=lat,lon (la ubicación solo se usa en el navegador y en esa URL).
import { useRouter } from "next/navigation";
import { useState } from "react";
import FiltroZona from "@/features/consulta/FiltroZona";
import { useHidratado } from "@/lib/almacen";
import { pedirUbicacion, useUbicacion } from "@/lib/ubicacion";

export default function FiltroFauna({ comunidades, cuando }: { comunidades: string[]; cuando: string }) {
  const router = useRouter();
  const js = useHidratado();
  const ubic = useUbicacion();
  const [estado, setEstado] = useState("");

  const ir = (u: { lat: number; lon: number }) =>
    router.push(`/fauna?cuando=${cuando}&cerca=${u.lat.toFixed(2)},${u.lon.toFixed(2)}`);

  async function cerca() {
    if (ubic) return ir(ubic); // la ubicación ya guardada en este navegador
    setEstado("Buscando tu ubicación…");
    const r = await pedirUbicacion();
    if (!r.ok) return setEstado(r.error);
    setEstado("");
    ir(r.ubic);
  }

  return (
    <div className="filtro-fauna">
      <FiltroZona
        comunidades={comunidades}
        fecha={cuando}
        accion="/fauna"
        sinCerca
        onCambiaZona={(c) => router.push(`/fauna?cuando=${cuando}&ccaa=${encodeURIComponent(c)}`)}
      />
      {js && (
        <>
          <button type="button" className="boton" onClick={cerca}>
            Cerca de mí
          </button>
          {estado && (
            <span role="status" className="estado-ubic">
              {estado}
            </span>
          )}
        </>
      )}
    </div>
  );
}
