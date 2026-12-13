"use client";
// Línea de zona de «Dónde ir» en fauna (specs 030j y 031a). Dice qué pasa: «Cerca de ti · lugares a menos de 100 km, del
// más cercano al más lejano» o «En <zona> · Cerca de mí». Sin JavaScript: el formulario de comunidad (GET a /fauna, el
// proxy recuerda la comunidad) y «Cerca de mí» es un enlace a /zona. Con JavaScript, `CercaDeMi` pide la ubicación y lleva
// a /fauna?cerca=lat,lon (1 decimal, ~11 km).
import { useRouter } from "next/navigation";
import Link from "next/link";
import FiltroZona from "@/features/consulta/FiltroZona";
import Sep from "@/ui/Sep";

export default function FiltroFauna({
  comunidades,
  cuando,
  cerca,
  zona,
}: {
  comunidades: string[];
  cuando: string;
  cerca: boolean;
  zona: string | null;
}) {
  const router = useRouter();
  return (
    <div className="filtro-fauna">
      <div className="linea-zona" aria-live="polite">
        {cerca ? (
          <>
            <b>⌖ Cerca de ti</b>
            <Sep />
            a menos de 100 km, del más cercano al más lejano
            <Sep />
            <Link href="/zona?volver=/fauna">Cambiar zona</Link>
          </>
        ) : (
          <>
            <b>{zona ? `En ${zona}` : "En toda España"}</b>
            <Sep />
            <Link href="/zona?volver=/fauna">Cambiar zona</Link>
            {zona && (
              <>
                <Sep />
                <Link href="/zona?ccaa=&volver=/fauna">Ver toda España</Link>
              </>
            )}
          </>
        )}
      </div>
      <FiltroZona
        comunidades={comunidades}
        fecha={cuando}
        accion="/fauna"
        sinCerca
        onCambiaZona={(c) => router.push(`/fauna?cuando=${cuando}&ccaa=${encodeURIComponent(c)}`)}
      />
    </div>
  );
}
