// «¿Qué veo aquí?» (spec 030j: vive en /fauna/aqui): un lugar y un día → luz, tiempo, mejores franjas y especies. Es la
// herramienta de cliente de Fauna (con JavaScript); «Dónde ir» (/fauna) es la lista del servidor y funciona sin él.
import type { Metadata } from "next";
import FindeEspana from "@/features/fauna/FindeEspana";
import PlanificadorEspana from "@/features/fauna/PlanificadorEspana";
import { listaFenomenos } from "@/features/fauna/eventoFauna";
import { fechaLocal } from "@/lib/sol";

export const metadata: Metadata = {
  title: "Qué veo aquí un día: fauna de un lugar y un día",
  description: "Las especies que más se registran en un lugar y un día, con la luz y el tiempo para fotografiar.",
};

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ modo?: string }> };

export default async function PaginaAqui({ searchParams }: Props) {
  // ?modo=finde: la herramienta con la previsión del tiempo («Este finde» sin ella es la lista de /fauna)
  const finde = (await searchParams).modo === "finde";
  return (
    <main className="calendario espana" data-seccion="fauna">
      <header className="titular titular-compacto">
        <h1>{finde ? "Este finde" : "Qué veo aquí un día"}</h1>
        <p className="entradilla">
          {finde
            ? "Los mejores sitios cerca de ti para el sábado y el domingo, con la previsión del tiempo."
            : "Las especies que más se registran en un lugar y un día, con la luz y el tiempo para fotografiar."}
        </p>
      </header>
      {finde ? (
        <FindeEspana hoy={fechaLocal(new Date())} fenomenos={listaFenomenos()} />
      ) : (
        <PlanificadorEspana hoy={fechaLocal(new Date())} fenomenos={listaFenomenos()} />
      )}
      <details className="fuentes">
        <summary>De dónde salen los datos</summary>
        <p className="nota-pie">
          Luz: posición del sol calculada aquí. Tiempo y mareas: Open-Meteo (previsión hasta 16 días; más allá, lo
          normal en los diez últimos años). Especies: GBIF por cuadrícula de 10 km (cuánto se ve cada especie respecto a
          las de su grupo) y, para las aves, eBird (en qué parte de las listas sale). Recientes: eBird e iNaturalist.
          Las especies sensibles, solo por zonas.
        </p>
      </details>
    </main>
  );
}
