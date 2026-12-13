"use client";
// «Sitios para la noche (sin previsión)» (spec 028c): los 10 con mejor nota fija, con la misma fila que el ranking.
// Llega renderizado desde el servidor (sin JavaScript se ve igual); con JavaScript respeta «Cerca de mí» (027b) con
// los mismos `data-spot`.
import Link from "next/link";
import { MAX_SITIOS_NOCHE } from "@/features/spots/noche";
import { filtrar, useFiltroCerca } from "@/features/spots/filtro";
import { useUbicacion } from "@/lib/ubicacion";
import Cifra from "@/ui/Cifra";
import type { SitioNoche } from "@/features/lugares/datos";
import { mayuscula } from "@/lib/formato";

export default function SitiosNoche({ sitios }: { sitios: SitioNoche[] }) {
  const ubic = useUbicacion();
  const { radio } = useFiltroCerca();
  const visibles = filtrar(sitios, ubic, radio, "").slice(0, MAX_SITIOS_NOCHE);
  return (
    <section aria-labelledby="sitios-noche" className="bloque-ranking sitios-noche">
      <h2 id="sitios-noche" className="rotulo">
        Sitios para la noche (sin previsión)
      </h2>
      <p className="nota-pie">
        Cielo oscuro, sur despejado y acceso: lo que da de sí el sitio, sin el tiempo. Mira la previsión de las nubes
        antes de ir.
      </p>
      {visibles.length === 0 ? (
        <p className="vacio">Ningún sitio de noche a menos de {radio} km de ti. Amplía la distancia.</p>
      ) : (
        <ol className="ranking" aria-label="Sitios para la noche">
          {visibles.map((f, i) => (
            <li key={f.id}>
              <Link href={`/luz/spot/${f.id}`} className="fila" data-spot={f.id}>
                <span className="pos">{String(i + 1).padStart(2, "0")}</span>
                <span className="cifra-fija">
                  <Cifra nota={f.nota} />
                </span>
                <div className="fila-txt">
                  <h3>{mayuscula(f.nombre)}</h3>
                  <p className="meta">
                    <span>nota fija</span>
                    {f.km !== null && <span className="dist">{f.km < 10 ? f.km.toFixed(1) : Math.round(f.km)} km</span>}
                    {f.provincia && <span className="prov">{f.provincia}</span>}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
